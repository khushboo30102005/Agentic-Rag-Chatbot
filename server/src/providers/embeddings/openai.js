import { fetchJson } from "../../lib/http.js";

/** Any OpenAI-compatible /embeddings endpoint (OpenAI, Azure-compatible gateways, vLLM, LM Studio…). */
export class OpenAIEmbeddingProvider {
  constructor({ baseUrl, apiKey, model, batchSize }) {
    this.name = "openai";
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = apiKey;
    this.model = model;
    this.batchSize = batchSize;
  }

  async #embed(texts) {
    const data = await fetchJson(`${this.baseUrl}/embeddings`, {
      service: "OpenAI embeddings",
      timeoutMs: 120_000,
      headers: { authorization: `Bearer ${this.apiKey}` },
      body: { model: this.model, input: texts },
    });
    const vectors = [...data.data].sort((a, b) => a.index - b.index).map((d) => d.embedding);
    if (vectors.length !== texts.length) throw new Error("Embedding count mismatch");
    return { vectors, tokens: data.usage?.prompt_tokens ?? 0 };
  }

  embedDocuments(texts) {
    return this.#embed(texts);
  }

  async embedQuery(text) {
    const { vectors, tokens } = await this.#embed([text]);
    return { vector: vectors[0], tokens };
  }
}
