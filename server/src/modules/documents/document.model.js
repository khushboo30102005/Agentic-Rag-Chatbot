import mongoose from "mongoose";

export const DOCUMENT_STATUSES = ["uploaded", "processing", "indexed", "failed"];

const processingSchema = new mongoose.Schema(
  {
    stage: { type: String, default: null }, // validate | extract | clean | chunk | embed | store
    error: { type: String, default: null }, // user-facing failure reason
    attempts: { type: Number, default: 0 },
    chunkCount: { type: Number, default: null },
    characterCount: { type: Number, default: null },
    embeddingSpace: { type: String, default: null }, // provider:model that produced the vectors
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { _id: false },
);

const documentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    originalName: { type: String, required: true, maxlength: 255 },
    fileType: { type: String, required: true }, // pdf | docx | xlsx | pptx | txt | md | csv
    extension: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    checksum: { type: String, required: true }, // sha256 of the original bytes
    storageKey: { type: String, required: true },
    status: { type: String, enum: DOCUMENT_STATUSES, default: "uploaded", index: true },
    processing: { type: processingSchema, default: () => ({}) },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.userId; // implicit: always the requester
        delete ret.storageKey; // internal location, never exposed
        delete ret.checksum;
        return ret;
      },
    },
  },
);

documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ userId: 1, checksum: 1 });

export const Document = mongoose.model("Document", documentSchema);
