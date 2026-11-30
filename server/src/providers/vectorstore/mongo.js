import mongoose from "mongoose";

/**
 * MongoDB-backed vector store: exact (brute-force) cosine search over one user's chunks.
 *
 * Fine for development and small-to-medium knowledge bases (tens of thousands of chunks per user).
 * Use VECTOR_STORE=qdrant for larger deployments. The interface is identical.
 * Vectors are L2-normalised on write, so cosine similarity is a dot product.
 */
const chunkSchema = new mongoose.Schema(
  {
    _id: { type: String }, // deterministic: `${documentId}:${chunkIndex}`
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, required: true },
    space: { type: String, required: true }, // embedding provider:model
    chunkIndex: { type: Number, required: true },
    text: { type: String, required: true },
    page: { type: Number, default: null },
    location: { type: String, default: null }, // e.g. "Sheet: Revenue"
    embedding: { type: [Number], required: true },
  },
  { versionKey: false, timestamps: { createdAt: true, updatedAt: false } },
);
chunkSchema.index({ userId: 1, space: 1, documentId: 1 });
chunkSchema.index({ documentId: 1 });

export const Chunk = mongoose.models.Chunk ?? mongoose.model("Chunk", chunkSchema);

function normalize(v) {
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  return v.map((x) => x / n);
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function requireUser(userId) {
  if (!userId) throw new Error("VectorStore: userId is required for every operation");
}

export class MongoVectorStore {
  name = "mongo";

  async upsert({ userId, space, chunks }) {
    requireUser(userId);
    if (!chunks.length) return;
    await Chunk.bulkWrite(
      chunks.map((c) => ({
        replaceOne: {
          filter: { _id: `${c.documentId}:${c.chunkIndex}`, userId },
          replacement: {
            _id: `${c.documentId}:${c.chunkIndex}`,
            userId,
            documentId: c.documentId,
            space,
            chunkIndex: c.chunkIndex,
            text: c.text,
            page: c.page ?? null,
            location: c.location ?? null,
            embedding: normalize(c.vector),
          },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }

  async search({ userId, space, vector, topK, minScore, documentIds }) {
    requireUser(userId);
    const q = normalize(vector);
    const filter = { userId: new mongoose.Types.ObjectId(String(userId)), space };
    // mongoose.trusted: these operators are built by server code, not taken from user input.
    if (documentIds) filter.documentId = mongoose.trusted({ $in: documentIds.map((id) => new mongoose.Types.ObjectId(String(id))) });

    // Stream embeddings only and keep the best K; fetch text just for the winners.
    const best = [];
    const cursor = Chunk.find(filter, { embedding: 1 }).lean().cursor({ batchSize: 500 });
    for await (const doc of cursor) {
      const score = dot(q, doc.embedding);
      if (score < minScore) continue;
      if (best.length < topK) {
        best.push({ id: doc._id, score });
        best.sort((a, b) => b.score - a.score);
      } else if (score > best[topK - 1].score) {
        best[topK - 1] = { id: doc._id, score };
        best.sort((a, b) => b.score - a.score);
      }
    }
    if (!best.length) return [];

    const rows = await Chunk.find(
      { _id: mongoose.trusted({ $in: best.map((b) => b.id) }), userId: filter.userId },
      { embedding: 0 },
    ).lean();
    const byId = new Map(rows.map((r) => [r._id, r]));
    return best
      .map(({ id, score }) => {
        const r = byId.get(id);
        return r && {
          id,
          score,
          documentId: String(r.documentId),
          chunkIndex: r.chunkIndex,
          text: r.text,
          page: r.page,
          location: r.location,
        };
      })
      .filter(Boolean);
  }

  async deleteByDocument({ userId, documentId }) {
    requireUser(userId);
    await Chunk.deleteMany({ userId, documentId });
  }

  async countByDocument({ userId, documentId }) {
    requireUser(userId);
    return Chunk.countDocuments({ userId, documentId });
  }
}
