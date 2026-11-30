import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";
import { Document, DOCUMENT_STATUSES } from "./document.model.js";
import { getFileType, verifySignature } from "./fileTypes.js";
import { storage, documentKey } from "../../providers/storage/index.js";
import { ingestion } from "../../rag/ingestion.js";
import { recordActivity } from "../activity/activity.service.js";
import { HttpError } from "../../lib/HttpError.js";
import { logger } from "../../lib/logger.js";

/*
 * Every function takes `userId` first and includes it in every query. Ownership is enforced
 * here, so a document id from another tenant just looks like "not found".
 */

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Strip directory parts and control characters; collapse whitespace; cap length. */
export function sanitizeDisplayName(name) {
  const base = String(name).split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 200);
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    fs.createReadStream(filePath)
      .on("data", (c) => hash.update(c))
      .on("error", reject)
      .on("end", () => resolve(hash.digest("hex")));
  });
}

async function findOwned(userId, documentId) {
  const doc = await Document.findOne({ _id: documentId, userId });
  if (!doc) throw HttpError.notFound("Document not found.");
  return doc;
}

export async function listDocuments(userId, { q, status, limit, offset }) {
  const owner = { userId: new mongoose.Types.ObjectId(userId) };
  const filter = { ...owner };
  // A RegExp instance (not a {$regex} object) so sanitizeFilter keeps blocking user-supplied operators.
  if (q) filter.name = new RegExp(escapeRegex(q), "i");
  if (status) filter.status = status;

  const [items, total, countsAgg, storageAgg] = await Promise.all([
    Document.find(filter).sort({ createdAt: -1 }).skip(offset).limit(limit),
    Document.countDocuments(filter),
    Document.aggregate([{ $match: owner }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Document.aggregate([{ $match: owner }, { $group: { _id: null, bytes: { $sum: "$sizeBytes" } } }]),
  ]);

  const counts = Object.fromEntries(DOCUMENT_STATUSES.map((s) => [s, 0]));
  for (const { _id, n } of countsAgg) counts[_id] = n;
  counts.all = DOCUMENT_STATUSES.reduce((sum, s) => sum + counts[s], 0);

  return { items, total, counts, storageBytes: storageAgg[0]?.bytes ?? 0 };
}

export async function getDocument(userId, documentId) {
  return findOwned(userId, documentId);
}

/**
 * Validate an uploaded temp file, move it into object storage and save its metadata.
 * The temp file is always removed, whatever the outcome.
 */
export async function createDocument(userId, file) {
  const tempPath = file.path;
  try {
    const fileType = getFileType(file.originalname);
    if (!fileType) throw HttpError.unsupported("Unsupported file type.");

    const signatureProblem = await verifySignature(tempPath, fileType);
    if (signatureProblem) throw HttpError.unsupported(signatureProblem);

    const checksum = await sha256File(tempPath);
    const duplicate = await Document.findOne({ userId, checksum }, { name: 1 });
    if (duplicate) {
      throw HttpError.conflict(`This file is already in your knowledge base as "${duplicate.name}".`, {
        code: "DUPLICATE_DOCUMENT",
        details: { documentId: String(duplicate._id) },
      });
    }

    const extension = path.extname(file.originalname).toLowerCase();
    const name = sanitizeDisplayName(file.originalname) || `Untitled${extension}`;
    const _id = new mongoose.Types.ObjectId();
    const storageKey = documentKey(userId, _id, extension);

    await storage.putFile(storageKey, tempPath);

    let doc;
    try {
      doc = await Document.create({
        _id,
        userId,
        name,
        originalName: name,
        fileType: fileType.type,
        extension,
        mimeType: fileType.mime,
        sizeBytes: file.size,
        checksum,
        storageKey,
        status: "uploaded",
        processing: {},
      });
    } catch (err) {
      await storage.delete(storageKey); // don't leave orphaned objects behind
      throw err;
    }

    await recordActivity(userId, "document.uploaded", `Uploaded ${doc.name}`, {
      kind: "document",
      id: doc._id,
      name: doc.name,
    });

    if (ingestion.available) await ingestion.enqueue(doc);
    return doc;
  } finally {
    await fsp.rm(tempPath, { force: true }).catch(() => {});
  }
}

export async function renameDocument(userId, documentId, rawName) {
  const doc = await findOwned(userId, documentId);
  let name = sanitizeDisplayName(rawName);
  if (!name) throw HttpError.badRequest("Name cannot be empty.");
  // Keep the original extension so the file type stays obvious.
  if (!name.toLowerCase().endsWith(doc.extension)) name = `${name}${doc.extension}`.slice(0, 200);
  if (name === doc.name) return doc;

  const previous = doc.name;
  doc.name = name;
  await doc.save();
  await recordActivity(userId, "document.renamed", `Renamed ${previous} to ${name}`, {
    kind: "document",
    id: doc._id,
    name,
  });
  return doc;
}

export async function deleteDocument(userId, documentId) {
  const doc = await findOwned(userId, documentId);

  // Order: vectors → file → metadata. If a step fails the metadata survives, so the user
  // can retry the delete instead of being left with unreachable data.
  await ingestion.removeDocumentVectors(doc);
  await storage.delete(doc.storageKey);
  await Document.deleteOne({ _id: doc._id, userId });

  await recordActivity(userId, "document.deleted", `Deleted ${doc.name}`, {
    kind: "document",
    id: doc._id,
    name: doc.name,
  });
}

export async function reprocessDocument(userId, documentId) {
  const doc = await findOwned(userId, documentId);
  if (!ingestion.available) {
    throw new HttpError(503, "Document processing is not available yet.", { code: "INGESTION_UNAVAILABLE" });
  }
  if (doc.status === "processing") throw HttpError.conflict("This document is already being processed.");

  await ingestion.removeDocumentVectors(doc);
  doc.status = "uploaded";
  doc.processing = { stage: null, error: null, attempts: doc.processing?.attempts ?? 0 };
  await doc.save();
  await ingestion.enqueue(doc);
  await recordActivity(userId, "document.reprocessed", `Reprocessing ${doc.name}`, {
    kind: "document",
    id: doc._id,
    name: doc.name,
  });
  return doc;
}

export async function openDocumentFile(userId, documentId) {
  const doc = await findOwned(userId, documentId);
  if (!(await storage.exists(doc.storageKey))) {
    logger.error("Stored file missing", { documentId: String(doc._id) });
    throw HttpError.notFound("The stored file could not be found.");
  }
  return { doc, stream: storage.createReadStream(doc.storageKey) };
}
