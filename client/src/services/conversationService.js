import { apiClient } from "./apiClient";
import { env } from "../lib/env";
import { postSse } from "../lib/sse";

/*
 * Conversations API.
 *   Conversation: { id, title, messageCount, lastMessageAt, createdAt, updatedAt }
 *   Message:      { id, conversationId, role, content, status: "complete"|"error"|"stopped", error,
 *                   sources: [{ index, documentId, documentName, fileType, page, location, snippet, score }],
 *                   followUps: string[], grounded, model, createdAt }
 *
 * streamMessage / regenerateMessage deliver server-sent events to onEvent(event, data):
 *   start { userMessage } · sources { sources } · delta { text } · done { message }
 *   error { message, assistantMessage? }
 */
const mock = () => import("../mocks/conversations.mock");
const useMock = () => env.isMocked("chat");
const base = () => `${env.apiBaseUrl}/conversations`;

export async function listConversations({ q } = {}) {
  if (useMock()) return (await mock()).listConversations({ q });
  const { data } = await apiClient.get("/conversations", { params: { q: q || undefined } });
  return data;
}

export async function createConversation() {
  if (useMock()) return (await mock()).createConversation();
  const { data } = await apiClient.post("/conversations", {});
  return data;
}

export async function getConversation(id, { signal } = {}) {
  if (useMock()) return (await mock()).getConversation(id);
  const { data } = await apiClient.get(`/conversations/${encodeURIComponent(id)}`, { signal });
  return data;
}

export async function renameConversation(id, title) {
  if (useMock()) return (await mock()).renameConversation(id, title);
  const { data } = await apiClient.patch(`/conversations/${encodeURIComponent(id)}`, { title });
  return data;
}

export async function deleteConversation(id) {
  if (useMock()) return (await mock()).deleteConversation(id);
  await apiClient.delete(`/conversations/${encodeURIComponent(id)}`);
}

export async function streamMessage(conversationId, content, { signal, onEvent }) {
  if (useMock()) return (await mock()).streamMessage(conversationId, content, { signal, onEvent });
  return postSse(`${base()}/${encodeURIComponent(conversationId)}/messages`, { body: { content }, signal, onEvent });
}

export async function regenerateMessage(conversationId, messageId, { signal, onEvent }) {
  if (useMock()) return (await mock()).regenerateMessage(conversationId, messageId, { signal, onEvent });
  return postSse(
    `${base()}/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/regenerate`,
    { signal, onEvent },
  );
}
