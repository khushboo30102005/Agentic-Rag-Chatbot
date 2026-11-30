// DEVELOPMENT MOCK — in-memory documents that run through a simulated processing lifecycle so
// the UI can be built and reviewed offline. Nothing is extracted, embedded or stored.
// Active only when VITE_MOCK_SERVICES includes "documents". See mocks/README.md.

const now = Date.now();
const minutes = (n) => new Date(now - n * 60_000).toISOString();

let docs = [
  seed("Product requirements v3.pdf", "pdf", 2_480_112, "indexed", 60 * 26, { chunkCount: 142, characterCount: 118_204 }),
  seed("Security policy.docx", "docx", 412_330, "indexed", 60 * 50, { chunkCount: 38, characterCount: 31_870 }),
  seed("Q3 revenue.xlsx", "xlsx", 96_400, "failed", 60 * 5, {
    stage: "extract",
    error: "The spreadsheet is password-protected, so its contents could not be read.",
  }),
  seed("Onboarding notes.md", "md", 8_210, "indexed", 25, { chunkCount: 6, characterCount: 7_960 }),
];

const textContent = new Map([
  [docs[3].id, "# Onboarding notes\n\n- Week 1: security training\n- Week 2: shadow the support team\n\n_Demo content._"],
]);

function seed(name, fileType, sizeBytes, status, ageMinutes, processing = {}) {
  const createdAt = minutes(ageMinutes);
  return {
    id: crypto.randomUUID(),
    name,
    originalName: name,
    fileType,
    extension: name.slice(name.lastIndexOf(".")),
    mimeType: "application/octet-stream",
    sizeBytes,
    status,
    processing: {
      stage: status === "indexed" ? "store" : null,
      error: null,
      attempts: 1,
      chunkCount: null,
      characterCount: null,
      startedAt: createdAt,
      completedAt: status === "uploaded" ? null : createdAt,
      ...processing,
    },
    createdAt,
    updatedAt: createdAt,
    isDemo: true,
  };
}

const delay = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(Object.assign(new Error("canceled"), { name: "CanceledError" }));
    });
  });

const fail = (status, message) => Promise.reject({ status, message });
const find = (id) => docs.find((d) => d.id === id);
const update = (id, patch) => {
  docs = docs.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d));
  return find(id);
};

/** Walks a document through processing stages; files named "*fail*" fail at the embed stage. */
function simulateProcessing(id) {
  const stages = ["extract", "clean", "chunk", "embed", "store"];
  const shouldFail = /fail/i.test(find(id)?.name ?? "");
  update(id, { status: "processing", processing: { ...find(id).processing, stage: "validate", startedAt: new Date().toISOString(), error: null } });
  stages.forEach((stage, i) => {
    setTimeout(() => {
      const d = find(id);
      if (!d || d.status !== "processing") return;
      if (shouldFail && stage === "embed") {
        update(id, {
          status: "failed",
          processing: { ...d.processing, stage, error: "Simulated failure (file name contains “fail”).", completedAt: new Date().toISOString() },
        });
        return;
      }
      const last = i === stages.length - 1;
      update(id, {
        status: last ? "indexed" : "processing",
        processing: {
          ...d.processing,
          stage,
          ...(last && {
            completedAt: new Date().toISOString(),
            chunkCount: Math.max(1, Math.round(d.sizeBytes / 1800)),
            characterCount: Math.round(d.sizeBytes * 0.8),
          }),
        },
      });
    }, 1200 * (i + 1));
  });
}

export async function listDocuments({ q, status } = {}) {
  await delay(250);
  const counts = { all: docs.length, uploaded: 0, processing: 0, indexed: 0, failed: 0 };
  docs.forEach((d) => counts[d.status]++);
  const items = docs
    .filter((d) => !status || d.status === status)
    .filter((d) => !q || d.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items, total: items.length, counts, storageBytes: docs.reduce((s, d) => s + d.sizeBytes, 0), isDemo: true };
}

export async function uploadDocument(file, { onProgress, signal } = {}) {
  if (docs.some((d) => d.originalName === file.name && d.sizeBytes === file.size)) {
    await delay(300, signal);
    return fail(409, `This file is already in your knowledge base as "${file.name}".`);
  }
  for (let p = 0.1; p < 1; p += 0.15) {
    await delay(160, signal);
    onProgress?.(p);
  }
  onProgress?.(1);
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  const doc = seed(file.name, ext.slice(1).replace("markdown", "md"), file.size, "uploaded", 0, { attempts: 0, startedAt: null });
  docs = [doc, ...docs];
  if (/^\.(txt|md|markdown|csv)$/.test(ext)) textContent.set(doc.id, await file.text());
  setTimeout(() => simulateProcessing(doc.id), 600);
  return doc;
}

export async function renameDocument(id, name) {
  await delay(200);
  const d = find(id);
  if (!d) return fail(404, "Document not found.");
  const clean = name.trim();
  if (!clean) return fail(400, "Name cannot be empty.");
  return update(id, { name: clean.toLowerCase().endsWith(d.extension) ? clean : `${clean}${d.extension}` });
}

export async function deleteDocument(id) {
  await delay(250);
  if (!find(id)) return fail(404, "Document not found.");
  docs = docs.filter((d) => d.id !== id);
  textContent.delete(id);
}

export async function reprocessDocument(id) {
  await delay(200);
  const d = find(id);
  if (!d) return fail(404, "Document not found.");
  if (d.status === "processing") return fail(409, "This document is already being processed.");
  const doc = update(id, { status: "uploaded", processing: { ...d.processing, attempts: d.processing.attempts + 1, error: null } });
  setTimeout(() => simulateProcessing(id), 400);
  return doc;
}

export async function fetchDocumentFile(id) {
  await delay(200);
  const d = find(id);
  if (!d) return fail(404, "Document not found.");
  if (textContent.has(id)) return new Blob([textContent.get(id)], { type: "text/plain" });
  return fail(404, "Demo documents have no stored file.");
}

export async function getDocument(id) {
  await delay(120);
  return find(id) ?? fail(404, "Document not found.");
}
