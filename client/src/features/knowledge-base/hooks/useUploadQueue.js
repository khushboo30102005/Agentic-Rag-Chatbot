import { useCallback, useEffect, useRef, useState } from "react";
import { uploadDocument } from "../../../services/documentService";
import { isCanceled } from "../../../services/apiClient";
import { fileExtension } from "../../../config/files";

const CONCURRENCY = 3;
const DONE_TTL_MS = 4000;

/**
 * Client-side upload queue: validates files, uploads up to CONCURRENCY at a time, tracks
 * per-file progress and supports cancel / retry / dismiss.
 *
 * Item: { id, file, status: "queued" | "uploading" | "done" | "error" | "canceled", progress, error }
 */
export function useUploadQueue({ limits, onUploaded }) {
  const [items, setItems] = useState([]);
  const controllers = useRef(new Map());
  const onUploadedRef = useRef(onUploaded);
  onUploadedRef.current = onUploaded;

  const patch = useCallback((id, p) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x))), []);

  const validate = useCallback(
    (file) => {
      const ext = fileExtension(file.name);
      if (!limits.acceptedExtensions.includes(ext)) return `Unsupported file type${ext ? ` (${ext})` : ""}.`;
      if (file.size === 0) return "The file is empty.";
      if (file.size > limits.maxUploadBytes)
        return `Larger than the ${Math.round(limits.maxUploadBytes / 1024 / 1024)} MB limit.`;
      return null;
    },
    [limits],
  );

  const addFiles = useCallback(
    (files) => {
      const next = Array.from(files).map((file) => {
        const error = validate(file);
        return { id: crypto.randomUUID(), file, status: error ? "error" : "queued", progress: 0, error, rejected: !!error };
      });
      setItems((xs) => [...next, ...xs]);
    },
    [validate],
  );

  // Scheduler: start queued items while under the concurrency limit.
  useEffect(() => {
    const active = items.filter((x) => x.status === "uploading").length;
    const toStart = items.filter((x) => x.status === "queued").slice(0, Math.max(0, CONCURRENCY - active));
    for (const item of toStart) {
      const controller = new AbortController();
      controllers.current.set(item.id, controller);
      patch(item.id, { status: "uploading", progress: 0 });
      uploadDocument(item.file, {
        signal: controller.signal,
        onProgress: (p) => patch(item.id, { progress: p }),
      })
        .then((doc) => {
          patch(item.id, { status: "done", progress: 1, documentId: doc.id });
          onUploadedRef.current?.(doc);
          // Successful rows clear themselves; errors stay until dismissed.
          setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== item.id)), DONE_TTL_MS);
        })
        .catch((err) => {
          if (isCanceled(err)) patch(item.id, { status: "canceled" });
          else
            patch(item.id, {
              status: "error",
              error: err.message ?? "Upload failed.",
              // Only transient failures are worth retrying (network, rate limit, server error).
              rejected: !(err.status === 0 || err.status === 429 || err.status >= 500),
            });
        })
        .finally(() => controllers.current.delete(item.id));
    }
  }, [items, patch]);

  useEffect(() => () => controllers.current.forEach((c) => c.abort()), []);

  const cancel = useCallback((id) => controllers.current.get(id)?.abort(), []);
  const retry = useCallback((id) => patch(id, { status: "queued", error: null, progress: 0 }), [patch]);
  const dismiss = useCallback((id) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const clearFinished = useCallback(
    () => setItems((xs) => xs.filter((x) => x.status === "uploading" || x.status === "queued")),
    [],
  );

  return { items, addFiles, cancel, retry, dismiss, clearFinished };
}
