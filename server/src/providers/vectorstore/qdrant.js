import crypto from "node:crypto";
import { fetchJson, UpstreamError } from "../../lib/http.js";

/**
 * Qdrant adapter over its REST API.
 *
 * One collection per vector size (`rag_chunks_<dims>`). Every point carries userId, documentId
 * and the embedding space in its payload, and every query and delete filters on userId.
 *
 * NOTE: written against the Qdrant REST API but not yet exercised against a running Qdrant
 * in this project. Test it before switching VECTOR_STORE=qdrant.
 */
const PREFIX = "rag_chunks_";

/** Qdrant ids must be unsigned ints or UUIDs; derive a stable UUID from documentId + chunk index. */
function pointId(documentId, chunkIndex) {
  const h = crypto.createHash("sha256").update(`${documentId}:${chunkIndex}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function requireUser(userId) {
  if (!userId) throw new Error("VectorStore: userId is required for every operation");
}

export class QdrantVectorStore {
  name = "qdrant";
  #ready = new Map(); // collection -> Promise

  constructor({ url, apiKey }) {
    this.url = url.replace(/\/$/, "");
    this.headers = apiKey ? { "api-key": apiKey } : {};
  }

  #req(path, { method = "POST", body } = {}) {
    return fetchJson(`${this.url}${path}`, { method, body, headers: this.headers, service: "Qdrant", timeoutMs: 60_000 });
  }

  async #ensureCollection(dims) {
    const name = `${PREFIX}${dims}`;
    if (!this.#ready.has(name)) {
      this.#ready.set(
        name,
        (async () => {
          try {
            await this.#req(`/collections/${name}`, { method: "GET" });
          } catch (err) {
            if (!(err instanceof UpstreamError) || err.status !== 404) throw err;
            await this.#req(`/collections/${name}`, { method: "PUT", body: { vectors: { size: dims, distance: "Cosine" } } });
            for (const field of ["userId", "documentId", "space"]) {
              await this.#req(`/collections/${name}/index?wait=true`, {
                method: "PUT",
                body: { field_name: field, field_schema: "keyword" },
              });
            }
          }
          return name;
        })().catch((err) => {
          this.#ready.delete(name);
          throw err;
        }),
      );
    }
    return this.#ready.get(name);
  }

  async #collections() {
    const data = await this.#req("/collections", { method: "GET" });
    return (data.result?.collections ?? []).map((c) => c.name).filter((n) => n.startsWith(PREFIX));
  }

  async upsert({ userId, space, chunks }) {
    requireUser(userId);
    if (!chunks.length) return;
    const collection = await this.#ensureCollection(chunks[0].vector.length);
    await this.#req(`/collections/${collection}/points?wait=true`, {
      method: "PUT",
      body: {
        points: chunks.map((c) => ({
          id: pointId(c.documentId, c.chunkIndex),
          vector: c.vector,
          payload: {
            userId: String(userId),
            documentId: String(c.documentId),
            space,
            chunkIndex: c.chunkIndex,
            text: c.text,
            page: c.page ?? null,
            location: c.location ?? null,
          },
        })),
      },
    });
  }

  async search({ userId, space, vector, topK, minScore, documentIds }) {
    requireUser(userId);
    const collection = await this.#ensureCollection(vector.length);
    const must = [
      { key: "userId", match: { value: String(userId) } },
      { key: "space", match: { value: space } },
    ];
    if (documentIds) must.push({ key: "documentId", match: { any: documentIds.map(String) } });
    const data = await this.#req(`/collections/${collection}/points/query`, {
      body: { query: vector, limit: topK, score_threshold: minScore, with_payload: true, filter: { must } },
    });
    return (data.result?.points ?? []).map((p) => ({
      id: String(p.id),
      score: p.score,
      documentId: p.payload.documentId,
      chunkIndex: p.payload.chunkIndex,
      text: p.payload.text,
      page: p.payload.page,
      location: p.payload.location,
    }));
  }

  async deleteByDocument({ userId, documentId }) {
    requireUser(userId);
    const filter = {
      must: [
        { key: "userId", match: { value: String(userId) } },
        { key: "documentId", match: { value: String(documentId) } },
      ],
    };
    for (const c of await this.#collections()) {
      await this.#req(`/collections/${c}/points/delete?wait=true`, { body: { filter } });
    }
  }

  async countByDocument({ userId, documentId }) {
    requireUser(userId);
    let total = 0;
    for (const c of await this.#collections()) {
      const data = await this.#req(`/collections/${c}/points/count`, {
        body: {
          exact: true,
          filter: {
            must: [
              { key: "userId", match: { value: String(userId) } },
              { key: "documentId", match: { value: String(documentId) } },
            ],
          },
        },
      });
      total += data.result?.count ?? 0;
    }
    return total;
  }
}
