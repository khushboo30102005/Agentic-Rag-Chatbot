import mongoose from "mongoose";
import { Conversation, DEFAULT_TITLE } from "./conversation.model.js";
import { Message } from "./message.model.js";
import { recordActivity } from "../activity/activity.service.js";
import { HttpError } from "../../lib/HttpError.js";

const HISTORY_TURNS = 10;
const MAX_MESSAGES_RETURNED = 500;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every lookup includes userId, so another tenant's conversation simply doesn't exist. */
export async function findOwnedConversation(userId, id) {
  const conversation = await Conversation.findOne({ _id: id, userId });
  if (!conversation) throw HttpError.notFound("Conversation not found.");
  return conversation;
}

export async function listConversations(userId, { q, limit, offset }) {
  const filter = { userId };
  if (q) filter.title = new RegExp(escapeRegex(q), "i");
  const [items, total] = await Promise.all([
    Conversation.find(filter).sort({ lastMessageAt: -1 }).skip(offset).limit(limit),
    Conversation.countDocuments(filter),
  ]);
  return { items, total };
}

export async function createConversation(userId, { title } = {}) {
  const conversation = await Conversation.create({
    userId,
    title: title?.trim() || DEFAULT_TITLE,
    titleEdited: Boolean(title?.trim()),
  });
  await recordActivity(userId, "conversation.created", `Started a conversation`, {
    kind: "conversation",
    id: conversation._id,
    name: conversation.title,
  });
  return conversation;
}

export async function getConversationWithMessages(userId, id) {
  const conversation = await findOwnedConversation(userId, id);
  const messages = await Message.find({ conversationId: conversation._id, userId })
    .sort({ createdAt: 1, _id: 1 })
    .limit(MAX_MESSAGES_RETURNED);
  return { conversation, messages };
}

export async function renameConversation(userId, id, title) {
  const conversation = await findOwnedConversation(userId, id);
  conversation.title = title.trim();
  conversation.titleEdited = true;
  await conversation.save();
  return conversation;
}

export async function deleteConversation(userId, id) {
  const conversation = await findOwnedConversation(userId, id);
  await Message.deleteMany({ conversationId: conversation._id, userId });
  await Conversation.deleteOne({ _id: conversation._id, userId });
}

/** Completed turns before `before` (oldest first), used as conversational context. */
export async function loadHistory(userId, conversationId, before) {
  const rows = await Message.find(
    {
      conversationId,
      userId,
      status: "complete",
      // mongoose.trusted: server-built operator (sanitizeFilter would otherwise strip it).
      ...(before && { createdAt: mongoose.trusted({ $lt: before }) }),
    },
    { role: 1, content: 1 },
  )
    .sort({ createdAt: -1, _id: -1 })
    .limit(HISTORY_TURNS)
    .lean();
  return rows.reverse().map((m) => ({ role: m.role, content: m.content }));
}

/** Title a conversation from its first question, unless the user has renamed it. */
function titleFrom(question) {
  const oneLine = question.replace(/\s+/g, " ").trim();
  return oneLine.length > 60 ? `${oneLine.slice(0, 57).replace(/\s+\S*$/, "")}…` : oneLine;
}

export async function addUserMessage(userId, conversation, content) {
  const message = await Message.create({ conversationId: conversation._id, userId, role: "user", content });
  const update = { $inc: { messageCount: 1 }, $set: { lastMessageAt: message.createdAt } };
  if (!conversation.titleEdited && conversation.title === DEFAULT_TITLE) update.$set.title = titleFrom(content);
  await Conversation.updateOne({ _id: conversation._id, userId }, update);
  return message;
}

export async function saveAssistantMessage(userId, conversationId, fields) {
  const message = await Message.create({ conversationId, userId, role: "assistant", ...fields });
  await Conversation.updateOne(
    { _id: conversationId, userId },
    { $inc: { messageCount: 1 }, $set: { lastMessageAt: message.createdAt } },
  );
  return message;
}

/**
 * For "regenerate": the assistant message to replace and the user message that prompted it.
 * Only the latest exchange can be regenerated, so the history stays consistent.
 */
export async function takeLastExchange(userId, conversation, assistantMessageId) {
  const last = await Message.find({ conversationId: conversation._id, userId }).sort({ createdAt: -1, _id: -1 }).limit(2);
  const [assistant, user] = last;
  if (!assistant || String(assistant._id) !== String(assistantMessageId) || assistant.role !== "assistant" || user?.role !== "user") {
    throw HttpError.conflict("Only the latest answer can be regenerated.");
  }
  await Message.deleteOne({ _id: assistant._id, userId });
  await Conversation.updateOne({ _id: conversation._id, userId }, { $inc: { messageCount: -1 } });
  return user;
}
