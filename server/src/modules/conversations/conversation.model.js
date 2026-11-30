import mongoose from "mongoose";

export const DEFAULT_TITLE = "New conversation";

const conversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120, default: DEFAULT_TITLE },
    titleEdited: { type: Boolean, default: false }, // stop auto-titling once the user renames
    messageCount: { type: Number, default: 0 },
    lastMessageAt: { type: Date, default: () => new Date() },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.userId;
        delete ret.titleEdited;
        return ret;
      },
    },
  },
);
conversationSchema.index({ userId: 1, lastMessageAt: -1 });

export const Conversation = mongoose.model("Conversation", conversationSchema);
