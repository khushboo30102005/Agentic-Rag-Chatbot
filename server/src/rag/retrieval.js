import mongoose from "mongoose";
import { Document } from "../modules/documents/document.model.js";
import { recordUsage } from "../modules/usage/usage.service.js";
import { embeddings, embeddingSpace } from "../providers/embeddings/index.js";
import { vectorStore } from "../providers/vectorstore/index.js";

/**
 * Retrieval pipeline: query → embed → vector search (scoped to the user) → similarity threshold
 * → join with live document metadata.
 *
 * Results are re-checked against MongoDB, so only documents the user owns that are still indexed
 * can ever be returned, even if a stale vector survived somewhere.
 */
export async function retrieve({ userId, query, topK, minScore, documentIds }) {
  const { vector, tokens } = await embeddings.embedQuery(query);
  await recordUsage({
    userId,
    kind: "embedding",
    purpose: "query",
    provider: embeddings.name,
    model: embeddings.model,
    inputTokens: tokens,
  });

  // Over-fetch slightly so filtering out stale hits still leaves topK results.
  const hits = await vectorStore.search({
    userId,
    space: embeddingSpace,
    vector,
    topK: topK + 5,
    minScore,
    documentIds,
  });
  if (!hits.length) return [];

  const ids = [...new Set(hits.map((h) => h.documentId))].map((id) => new mongoose.Types.ObjectId(id));
  // mongoose.trusted: server-built operators (sanitizeFilter would otherwise strip them).
  const docs = await Document.find({ _id: mongoose.trusted({ $in: ids }), userId, status: "indexed" }, { name: 1, fileType: 1 }).lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));

  return hits
    .filter((h) => byId.has(h.documentId))
    .slice(0, topK)
    .map((h) => ({
      ...h,
      documentName: byId.get(h.documentId).name,
      fileType: byId.get(h.documentId).fileType,
    }));
}

/** Indexed documents the user has, and how many are indexed with a different embedding model. */
export async function indexedDocumentStats(userId) {
  const [indexed, stale] = await Promise.all([
    Document.countDocuments({ userId, status: "indexed" }),
    Document.countDocuments({ userId, status: "indexed", "processing.embeddingSpace": mongoose.trusted({ $nin: [embeddingSpace, null] }) }),
  ]);
  return { indexed, stale };
}
