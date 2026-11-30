// DEVELOPMENT MOCK — in-memory conversations with a simulated token stream, so the assistant UI
// works offline. No retrieval or generation happens. Every reply is flagged isDemo and says so.
// Active only when VITE_MOCK_SERVICES includes "chat". See mocks/README.md.

let conversations = [];
const messages = new Map(); // conversationId -> Message[]

const now = () => new Date().toISOString();
const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
const notFound = () => Promise.reject({ status: 404, message: "Conversation not found." });
const touch = (id, patch = {}) => {
  conversations = conversations.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: now() } : c));
};

export async function listConversations({ q } = {}) {
  await wait(120);
  const items = [...conversations]
    .filter((c) => !q || c.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  return { items, total: items.length };
}

export async function createConversation() {
  await wait(80);
  const c = { id: crypto.randomUUID(), title: "New conversation", messageCount: 0, lastMessageAt: now(), createdAt: now(), updatedAt: now() };
  conversations = [c, ...conversations];
  messages.set(c.id, []);
  return c;
}

export async function getConversation(id) {
  await wait(120);
  const c = conversations.find((x) => x.id === id);
  if (!c) return notFound();
  return { ...c, messages: messages.get(id) ?? [] };
}

export async function renameConversation(id, title) {
  await wait(100);
  if (!conversations.some((c) => c.id === id)) return notFound();
  touch(id, { title: title.trim() });
  return conversations.find((c) => c.id === id);
}

export async function deleteConversation(id) {
  await wait(100);
  conversations = conversations.filter((c) => c.id !== id);
  messages.delete(id);
}

function push(conversationId, message) {
  const list = messages.get(conversationId) ?? [];
  list.push(message);
  messages.set(conversationId, list);
  const c = conversations.find((x) => x.id === conversationId);
  touch(conversationId, {
    messageCount: list.length,
    lastMessageAt: message.createdAt,
    ...(c?.title === "New conversation" && message.role === "user" && { title: message.content.slice(0, 60) }),
  });
}

async function streamReply(conversationId, question, { signal, onEvent }) {
  const sources = [
    { index: 1, documentId: "demo-1", documentName: "example-source.pdf", fileType: "pdf", page: 3, location: null, snippet: "Example citation shown for layout preview only.", score: 0.8 },
  ];
  onEvent("sources", { sources });
  const text = [
    "**This is a demo reply.** The assistant is running with mock services, so nothing was retrieved from your documents [1].",
    "",
    `You asked: _"${question.slice(0, 140)}"_`,
    "",
    "Set `VITE_MOCK_SERVICES=` (empty) and run the API to get real, grounded answers.",
  ].join("\n");
  let shown = "";
  try {
    await wait(500, signal);
    for (const word of text.split(/(?<=\s)/)) {
      await wait(25, signal);
      shown += word;
      onEvent("delta", { text: word });
    }
  } catch (err) {
    push(conversationId, { id: crypto.randomUUID(), conversationId, role: "assistant", content: shown, status: "stopped", sources, followUps: [], createdAt: now(), isDemo: true });
    throw err;
  }
  const message = {
    id: crypto.randomUUID(),
    conversationId,
    role: "assistant",
    content: text,
    status: "complete",
    sources,
    followUps: ["How do I upload documents?", "Which file types are supported?"],
    grounded: false,
    createdAt: now(),
    isDemo: true,
  };
  push(conversationId, message);
  onEvent("done", { message });
}

export async function streamMessage(conversationId, content, { signal, onEvent }) {
  if (!messages.has(conversationId)) return notFound();
  const userMessage = { id: crypto.randomUUID(), conversationId, role: "user", content, status: "complete", createdAt: now() };
  push(conversationId, userMessage);
  onEvent("start", { userMessage });
  return streamReply(conversationId, content, { signal, onEvent });
}

export async function regenerateMessage(conversationId, messageId, { signal, onEvent }) {
  const list = messages.get(conversationId);
  if (!list) return notFound();
  const idx = list.findIndex((m) => m.id === messageId);
  if (idx !== list.length - 1 || list[idx - 1]?.role !== "user") {
    return Promise.reject({ status: 409, message: "Only the latest answer can be regenerated." });
  }
  list.splice(idx, 1);
  const userMessage = list[idx - 1];
  onEvent("start", { userMessage });
  return streamReply(conversationId, userMessage.content, { signal, onEvent });
}
