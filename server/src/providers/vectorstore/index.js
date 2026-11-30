import { env } from "../../config/env.js";
import { MongoVectorStore } from "./mongo.js";
import { QdrantVectorStore } from "./qdrant.js";

/**
 * VectorStore interface (every method requires userId and filters by it internally):
 *   upsert({ userId, space, chunks: [{ documentId, chunkIndex, text, page, location, vector }] })
 *   search({ userId, space, vector, topK, minScore, documentIds? })
 *     → [{ id, score, documentId, chunkIndex, text, page, location }]   (best first)
 *   deleteByDocument({ userId, documentId })
 *   countByDocument({ userId, documentId }) → number
 */
function create() {
  switch (env.VECTOR_STORE) {
    case "qdrant":
      return new QdrantVectorStore({ url: env.QDRANT_URL, apiKey: env.QDRANT_API_KEY });
    default:
      return new MongoVectorStore();
  }
}

export const vectorStore = create();
