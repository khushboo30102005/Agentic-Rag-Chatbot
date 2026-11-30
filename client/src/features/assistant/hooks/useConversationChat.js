import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "../../../services/conversationService";
import { isCanceled } from "../../../services/apiClient";

const tempId = () => `tmp-${crypto.randomUUID()}`;

/**
 * Messages of one conversation, with streaming send / stop / regenerate.
 *
 * Client-only statuses on top of the server's (complete | error | stopped):
 *   pending   — waiting for the first token
 *   streaming — tokens arriving
 *
 * `conversationId` null means a new, unsaved conversation; the first send creates it and calls
 * onCreated(conversation) so the page can update the URL without reloading the messages.
 */
export function useConversationChat(conversationId, { onCreated, onStarted, onSettled } = {}) {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState(conversationId ? "loading" : "ready"); // loading | ready | notFound | error
  const [loadError, setLoadError] = useState(null);
  const abortRef = useRef(null);
  const createdIdRef = useRef(null); // the conversation we just created: don't reload it
  const activeIdRef = useRef(conversationId); // guards late syncs after switching conversations
  const callbacks = useRef({ onCreated, onStarted, onSettled });
  callbacks.current = { onCreated, onStarted, onSettled };

  const busy = messages.some((m) => m.status === "pending" || m.status === "streaming");

  const fetchMessages = useCallback(async (id, { silent = false, signal } = {}) => {
    if (!silent) setStatus("loading");
    try {
      const data = await api.getConversation(id, { signal });
      setMessages(data.messages);
      setStatus("ready");
    } catch (err) {
      if (isCanceled(err)) return;
      if (err.status === 404) setStatus("notFound");
      else {
        setLoadError(err.message ?? "Could not load this conversation.");
        setStatus("error");
      }
    }
  }, []);

  // Load when switching conversations; abandon any in-flight answer from the previous one.
  useEffect(() => {
    activeIdRef.current = conversationId;
    if (conversationId && conversationId === createdIdRef.current) return;
    abortRef.current?.abort();
    createdIdRef.current = null;
    if (!conversationId) {
      setMessages([]);
      setStatus("ready");
      return;
    }
    const controller = new AbortController();
    fetchMessages(conversationId, { signal: controller.signal });
    return () => controller.abort();
  }, [conversationId, fetchMessages]);

  useEffect(() => () => abortRef.current?.abort(), []);

  /** Run one streamed answer into the placeholder message `placeholderId`. */
  const runStream = useCallback(async (id, placeholderId, start) => {
    const controller = new AbortController();
    abortRef.current = controller;
    const patch = (fields) =>
      setMessages((ms) => ms.map((m) => (m.id === placeholderId ? { ...m, ...(typeof fields === "function" ? fields(m) : fields) } : m)));

    try {
      await start({
        signal: controller.signal,
        onEvent: (event, data) => {
          if (event === "start") {
            // Swap the optimistic user message for the stored one.
            setMessages((ms) => {
              const i = ms.findIndex((m) => m.id === placeholderId);
              const copy = [...ms];
              if (i > 0 && copy[i - 1].role === "user") copy[i - 1] = data.userMessage;
              return copy;
            });
            callbacks.current.onStarted?.();
          } else if (event === "sources") patch({ sources: data.sources });
          else if (event === "delta") patch((m) => ({ status: "streaming", content: (m.content ?? "") + data.text }));
          else if (event === "done") patch({ ...data.message, status: "complete" });
          else if (event === "error") patch({ ...(data.assistantMessage ?? {}), status: "error", error: data.message });
        },
      });
    } catch (err) {
      if (isCanceled(err)) {
        patch({ status: "stopped" });
        // The server stores the stopped answer as it notices the disconnect; sync to get its id.
        setTimeout(() => activeIdRef.current === id && fetchMessages(id, { silent: true }), 600);
      } else {
        patch({ status: "error", error: err.message ?? "Something went wrong." });
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      callbacks.current.onSettled?.();
    }
  }, [fetchMessages]);

  const send = useCallback(
    async (content) => {
      const text = content.trim();
      if (!text || busy) return false;

      const placeholderId = tempId();
      setMessages((ms) => [
        ...ms,
        { id: tempId(), role: "user", content: text, status: "complete" },
        { id: placeholderId, role: "assistant", content: "", status: "pending", sources: [] },
      ]);

      let id = conversationId;
      if (!id) {
        try {
          const created = await api.createConversation();
          id = created.id;
          createdIdRef.current = id;
          activeIdRef.current = id;
          callbacks.current.onCreated?.(created);
        } catch (err) {
          setMessages((ms) => ms.map((m) => (m.id === placeholderId ? { ...m, status: "error", error: err.message } : m)));
          return false;
        }
      }
      await runStream(id, placeholderId, (opts) => api.streamMessage(id, text, opts));
      return true;
    },
    [busy, conversationId, runStream],
  );

  const regenerate = useCallback(
    async (messageId) => {
      if (busy || !conversationId || String(messageId).startsWith("tmp-")) return;
      const placeholderId = tempId();
      setMessages((ms) =>
        ms.map((m) => (m.id === messageId ? { id: placeholderId, role: "assistant", content: "", status: "pending", sources: [] } : m)),
      );
      await runStream(conversationId, placeholderId, (opts) => api.regenerateMessage(conversationId, messageId, opts));
    },
    [busy, conversationId, runStream],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  return { messages, status, loadError, busy, send, regenerate, stop, reload: () => fetchMessages(conversationId) };
}
