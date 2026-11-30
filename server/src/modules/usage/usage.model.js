import mongoose from "mongoose";

/** One row per provider call, so analytics come from real consumption (Phase 5). */
const usageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    kind: { type: String, enum: ["embedding", "generation"], required: true },
    purpose: { type: String, enum: ["ingestion", "query", "answer"], required: true },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    documentId: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { versionKey: false, timestamps: { createdAt: true, updatedAt: false } },
);
usageSchema.index({ userId: 1, createdAt: -1 });

export const Usage = mongoose.model("Usage", usageSchema);
