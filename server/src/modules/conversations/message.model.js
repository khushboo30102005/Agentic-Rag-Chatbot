import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema(
  {
    index: Number,
    documentId: String,
    documentName: String,
    fileType: String,
    page: Number,
    location: String,
    snippet: String,
    score: Number,
  },
  { _id: false },
);

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, default: "", maxlength: 100_000 },
    // complete | error (generation failed) | stopped (user cancelled mid-answer)
    status: { type: String, enum: ["complete", "error", "stopped"], default: "complete" },
    error: { type: String, default: null },
    sources: { type: [sourceSchema], default: [] },
    followUps: { type: [String], default: [] },
    grounded: { type: Boolean, default: false },
    model: { type: String, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.conversationId = String(ret.conversationId);
        delete ret._id;
        delete ret.__v;
        delete ret.userId;
        return ret;
      },
    },
  },
);
messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ userId: 1 });

export const Message = mongoose.model("Message", messageSchema);
