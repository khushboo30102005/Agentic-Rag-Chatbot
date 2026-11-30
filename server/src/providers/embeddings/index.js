import { env } from "../../config/env.js";
import { OllamaEmbeddingProvider } from "./ollama.js";
import { OpenAIEmbeddingProvider } from "./openai.js";

/**
 * EmbeddingProvider interface:
 *   name, model, batchSize
 *   embedDocuments(texts[]) → { vectors: number[][], tokens }
 *   embedQuery(text)        → { vector: number[], tokens }
 *
 * Returns null when embeddings are disabled (EMBEDDING_PROVIDER=none); ingestion is then off.
 */
function create() {
  const common = { model: env.EMBEDDING_MODEL, batchSize: env.EMBEDDING_BATCH_SIZE };
  switch (env.EMBEDDING_PROVIDER) {
    case "ollama":
      return new OllamaEmbeddingProvider({ ...common, baseUrl: env.OLLAMA_BASE_URL });
    case "openai":
      return new OpenAIEmbeddingProvider({ ...common, baseUrl: env.OPENAI_BASE_URL, apiKey: env.OPENAI_API_KEY });
    default:
      return null;
  }
}

export const embeddings = create();

/** Identifies the vector space. Vectors from different models must never be compared. */
export const embeddingSpace = embeddings ? `${embeddings.name}:${embeddings.model}` : null;
