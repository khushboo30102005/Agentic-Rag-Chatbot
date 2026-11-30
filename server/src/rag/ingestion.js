import { env } from "../config/env.js";
import { Document } from "../modules/documents/document.model.js";
import { recordActivity } from "../modules/activity/activity.service.js";
import { recordUsage } from "../modules/usage/usage.service.js";
import { storage } from "../providers/storage/index.js";
import { embeddings, embeddingSpace } from "../providers/embeddings/index.js";
import { vectorStore } from "../providers/vectorstore/index.js";
import { UpstreamError } from "../lib/http.js";
import { logger } from "../lib/logger.js";
import { extract } from "./extractors/index.js";
import { cleanText } from "./cleaning.js";
import { chunkSegments } from "./chunking.js";
import { IngestionError } from "./errors.js";
import { JobQueue } from "./queue.js";

/*
 * Ingestion pipeline:
 *   claim (uploaded → processing) → extract → clean → chunk → embed → store → indexed
 * Any failure → status "failed" with the stage and a user-facing reason; partial vectors removed.
 */

const MAX_CHARACTERS = 5_000_000;
const MAX_CHUNKS = 20_000;
const UPSERT_BATCH = 256;

/** Knowledge-base settings. Per-user overrides arrive with the Settings module (Phase 5). */
export function getKnowledgeSettings(_userId) {
  return {
    chunkSize: env.CHUNK_SIZE,
    chunkOverlap: env.CHUNK_OVERLAP,
    topK: env.RETRIEVAL_TOP_K,
    minScore: env.RETRIEVAL_MIN_SCORE,
  };
}

function toUserMessage(err) {
  if (err instanceof IngestionError) return err.userMessage;
  if (err instanceof UpstreamError && err.service?.includes("embeddings")) {
    return err.status === 0
      ? "The embedding service couldn't be reached. Make sure it's running, then reprocess the document."
      : "The embedding service rejected the request. Check the embedding configuration, then reprocess.";
  }
  if (err instanceof UpstreamError && err.service === "Qdrant") {
    return "The vector database couldn't be reached. Reprocess the document once it's available.";
  }
  return "An unexpected error occurred while processing this document. Try reprocessing it.";
}

async function processDocument(documentId) {
  // Claim atomically, so a document is never processed twice at the same time.
  const doc = await Document.findOneAndUpdate(
    { _id: documentId, status: "uploaded" },
    {
      $set: {
        status: "processing",
        "processing.stage": "extract",
        "processing.error": null,
        "processing.startedAt": new Date(),
        "processing.completedAt": null,
        "processing.chunkCount": null,
        "processing.characterCount": null,
      },
      $inc: { "processing.attempts": 1 },
    },
    { new: true },
  );
  if (!doc) return; // deleted, or already claimed

  const userId = doc.userId;
  const settings = getKnowledgeSettings(userId);
  let stage = "extract";
  const setStage = async (next) => {
    stage = next;
    await Document.updateOne({ _id: doc._id, userId }, { $set: { "processing.stage": next } });
  };
  const started = Date.now();

  try {
    // 1. Extract
    let segments;
    try {
      segments = await extract(doc.fileType, await storage.readBuffer(doc.storageKey));
    } catch (err) {
      if (err instanceof IngestionError) throw err;
      throw new IngestionError("extract", "Text could not be extracted from this file.", { cause: err });
    }

    // 2. Clean
    await setStage("clean");
    segments = segments.map((s) => ({ ...s, text: cleanText(s.text) })).filter((s) => s.text);
    const characterCount = segments.reduce((n, s) => n + s.text.length, 0);
    if (characterCount === 0) {
      throw new IngestionError(
        "clean",
        doc.fileType === "pdf"
          ? "No readable text was found. This looks like a scanned PDF, and scanned pages (OCR) aren't supported yet."
          : "No readable text was found in this document.",
      );
    }
    if (characterCount > MAX_CHARACTERS) {
      throw new IngestionError("clean", "This document has too much text to index (over 5 million characters).");
    }

    // 3. Chunk
    await setStage("chunk");
    const chunks = chunkSegments(segments, { size: settings.chunkSize, overlap: settings.chunkOverlap });
    if (chunks.length > MAX_CHUNKS) {
      throw new IngestionError("chunk", `This document produces too many chunks to index (over ${MAX_CHUNKS}).`);
    }

    // 4. Embed (batched)
    await setStage("embed");
    const vectors = [];
    let embedTokens = 0;
    for (let i = 0; i < chunks.length; i += embeddings.batchSize) {
      const batch = chunks.slice(i, i + embeddings.batchSize);
      const { vectors: v, tokens } = await embeddings.embedDocuments(batch.map((c) => c.text));
      vectors.push(...v);
      embedTokens += tokens;
    }
    const dims = vectors[0]?.length;
    if (!dims || vectors.some((v) => v.length !== dims)) {
      throw new IngestionError("embed", "The embedding service returned inconsistent vectors.");
    }
    await recordUsage({
      userId,
      kind: "embedding",
      purpose: "ingestion",
      provider: embeddings.name,
      model: embeddings.model,
      inputTokens: embedTokens,
      documentId: doc._id,
    });

    // 5. Store (replace any vectors from a previous run)
    await setStage("store");
    await vectorStore.deleteByDocument({ userId, documentId: doc._id });
    for (let i = 0; i < chunks.length; i += UPSERT_BATCH) {
      await vectorStore.upsert({
        userId,
        space: embeddingSpace,
        chunks: chunks.slice(i, i + UPSERT_BATCH).map((c, j) => ({ ...c, documentId: doc._id, vector: vectors[i + j] })),
      });
    }

    // 6. Mark indexed, unless the document was deleted meanwhile (then drop the orphaned vectors).
    const done = await Document.findOneAndUpdate(
      { _id: doc._id, userId, status: "processing" },
      {
        $set: {
          status: "indexed",
          "processing.chunkCount": chunks.length,
          "processing.characterCount": characterCount,
          "processing.embeddingSpace": embeddingSpace,
          "processing.completedAt": new Date(),
        },
      },
      { new: true },
    );
    if (!done) {
      await vectorStore.deleteByDocument({ userId, documentId: doc._id });
      return;
    }
    logger.info("Document indexed", {
      documentId: String(doc._id),
      chunks: chunks.length,
      characters: characterCount,
      ms: Date.now() - started,
    });
    await recordActivity(userId, "document.processed", `Indexed ${doc.name} (${chunks.length} chunks)`, {
      kind: "document",
      id: doc._id,
      name: doc.name,
    });
  } catch (err) {
    const failedStage = err instanceof IngestionError ? err.stage : stage;
    logger.error("Document processing failed", { documentId: String(doc._id), stage: failedStage, err });
    await vectorStore.deleteByDocument({ userId, documentId: doc._id }).catch(() => {});
    const failed = await Document.findOneAndUpdate(
      { _id: doc._id, userId, status: "processing" },
      {
        $set: {
          status: "failed",
          "processing.stage": failedStage,
          "processing.error": toUserMessage(err),
          "processing.completedAt": new Date(),
        },
      },
    );
    if (failed) {
      await recordActivity(userId, "document.failed", `Processing failed for ${doc.name}`, {
        kind: "document",
        id: doc._id,
        name: doc.name,
      });
    }
  }
}

const queue = new JobQueue({ name: "ingestion", concurrency: env.INGESTION_CONCURRENCY, worker: processDocument });

export const ingestion = {
  available: Boolean(embeddings),

  async enqueue(document) {
    if (!embeddings) return;
    queue.add(String(document._id));
  },

  async removeDocumentVectors(document) {
    await vectorStore.deleteByDocument({ userId: document.userId, documentId: document._id });
  },

  /** On startup: re-queue documents left waiting or interrupted mid-processing by a restart. */
  async recover() {
    if (!embeddings) return 0;
    await Document.updateMany({ status: "processing" }, { $set: { status: "uploaded", "processing.stage": null } });
    const waiting = await Document.find({ status: "uploaded" }, { _id: 1 }).sort({ createdAt: 1 }).lean();
    waiting.forEach((d) => queue.add(String(d._id)));
    return waiting.length;
  },

  get queueSize() {
    return queue.size;
  },
};
