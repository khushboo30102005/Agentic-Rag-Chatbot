import * as service from "./documents.service.js";
import { TEXT_TYPES } from "./fileTypes.js";
import { HttpError } from "../../lib/HttpError.js";

// Express 5 forwards rejected promises to the error handler, so no try/catch wrappers needed.

export async function list(req, res) {
  const result = await service.listDocuments(req.user.id, req.query);
  res.json(result);
}

export async function get(req, res) {
  res.json(await service.getDocument(req.user.id, req.params.id));
}

export async function upload(req, res) {
  if (!req.file) throw HttpError.badRequest('No file received. Send it in the "file" field.');
  const doc = await service.createDocument(req.user.id, req.file);
  res.status(201).json(doc);
}

export async function rename(req, res) {
  res.json(await service.renameDocument(req.user.id, req.params.id, req.body.name));
}

export async function remove(req, res) {
  await service.deleteDocument(req.user.id, req.params.id);
  res.status(204).end();
}

export async function reprocess(req, res) {
  res.status(202).json(await service.reprocessDocument(req.user.id, req.params.id));
}

/** Stream the original file. Text types are inline; everything else downloads. */
export async function file(req, res) {
  const { doc, stream } = await service.openDocumentFile(req.user.id, req.params.id);
  const inline = TEXT_TYPES.has(doc.fileType) || doc.fileType === "pdf";
  const encoded = encodeURIComponent(doc.name);
  res.set({
    "Content-Type": doc.mimeType,
    "Content-Length": String(doc.sizeBytes),
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encoded}`,
    // User content is never trusted to run scripts, even if opened directly.
    "Content-Security-Policy": "sandbox",
    "Cache-Control": "private, no-store",
  });
  stream.on("error", (err) => res.destroy(err));
  stream.pipe(res);
}
