import { fetchJson } from "../../lib/http.js";

/**
 * Some embedding models are trained with task prefixes. Using them noticeably improves retrieval.
 * Models without a known prefix get plain text.
 */
const TASK_PREFIXES = {
  "nomic-embed-text": { document: "search_document: ", query: "search_query: " },
  "mxbai-embed-large": { document: "", query: "Represent this sentence for searching relevant passages: " },
};

function prefixesFor(model) {
  const base = model.split(":")[0];
  return TASK_PREFIXES[base] ?? { document: "", query: "" };
}

export class OllamaEmbeddingProvider {
  constructor({ baseUrl, model, batchSize }) {
    this.name = "ollama";
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.model = model;
    this.batchSize = batchSize;
    this.prefixes = prefixesFor(model);
  }

  async #embed(texts) {
    const data = await fetchJson(`${this.baseUrl}/api/embed`, {
      service: "Ollama embeddings",
      timeoutMs: 120_000,
      body: { model: this.model, input: texts, truncate: true },
    });
    if (!Array.isArray(data.embeddings) || data.embeddings.length !== texts.length) {
      throw new Error("Ollama returned an unexpected number of embeddings");
    }
    return { vectors: data.embeddings, tokens: data.prompt_eval_count ?? 0 };
  }

  async embedDocuments(texts) {
    return this.#embed(texts.map((t) => this.prefixes.document + t));
  }

  async embedQuery(text) {
    const { vectors, tokens } = await this.#embed([this.prefixes.query + text]);
    return { vector: vectors[0], tokens };
  }
}
