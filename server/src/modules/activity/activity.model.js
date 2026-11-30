import mongoose from "mongoose";

export const ACTIVITY_TYPES = [
  "document.uploaded",
  "document.processed",
  "document.failed",
  "document.renamed",
  "document.deleted",
  "document.reprocessed",
  "conversation.created",
  "settings.updated",
];

const activitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    message: { type: String, required: true, maxlength: 500 },
    target: {
      kind: { type: String },
      id: { type: mongoose.Schema.Types.ObjectId },
      name: { type: String },
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ userId: 1, createdAt: -1 });

export const Activity = mongoose.model("Activity", activitySchema);
