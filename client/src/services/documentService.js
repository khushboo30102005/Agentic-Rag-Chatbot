import { apiClient } from "./apiClient";
import { env } from "../lib/env";

/**
 * Document API. Shapes:
 *   Document: { id, name, originalName, fileType, extension, mimeType, sizeBytes, status,
 *               processing: { stage, error, attempts, chunkCount, characterCount, startedAt, completedAt },
 *               createdAt, updatedAt }
 *   List:     { items: Document[], total, counts: { all, uploaded, processing, indexed, failed }, storageBytes }
 */
const mock = () => import("../mocks/documents.mock");
const useMock = () => env.isMocked("documents");

export async function listDocuments({ q, status, signal } = {}) {
  if (useMock()) return (await mock()).listDocuments({ q, status });
  const { data } = await apiClient.get("/documents", { params: { q: q || undefined, status }, signal });
  return data;
}

/** Upload one file. `onProgress` receives 0–1. Abort with `signal`. */
export async function uploadDocument(file, { onProgress, signal } = {}) {
  if (useMock()) return (await mock()).uploadDocument(file, { onProgress, signal });
  const form = new FormData();
  form.append("file", file);
  const { data } = await apiClient.post("/documents", form, {
    signal,
    timeout: 0, // large files on slow links shouldn't hit the default timeout
    onUploadProgress: (e) => e.total && onProgress?.(e.loaded / e.total),
  });
  return data;
}

export async function renameDocument(id, name) {
  if (useMock()) return (await mock()).renameDocument(id, name);
  const { data } = await apiClient.patch(`/documents/${encodeURIComponent(id)}`, { name });
  return data;
}

export async function deleteDocument(id) {
  if (useMock()) return (await mock()).deleteDocument(id);
  await apiClient.delete(`/documents/${encodeURIComponent(id)}`);
}

export async function reprocessDocument(id) {
  if (useMock()) return (await mock()).reprocessDocument(id);
  const { data } = await apiClient.post(`/documents/${encodeURIComponent(id)}/reprocess`);
  return data;
}

/** Fetch the original file as a Blob (used for preview and download). */
export async function fetchDocumentFile(id, { signal } = {}) {
  if (useMock()) return (await mock()).fetchDocumentFile(id);
  const { data } = await apiClient.get(`/documents/${encodeURIComponent(id)}/file`, {
    responseType: "blob",
    signal,
  });
  return data;
}

export async function getDocument(id) {
  if (useMock()) return (await mock()).getDocument(id);
  const { data } = await apiClient.get(`/documents/${encodeURIComponent(id)}`);
  return data;
}
