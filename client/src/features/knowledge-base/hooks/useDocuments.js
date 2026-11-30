import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "../../../services/documentService";
import { isCanceled } from "../../../services/apiClient";

const POLL_MS = 3000;
const EMPTY_COUNTS = { all: 0, uploaded: 0, processing: 0, indexed: 0, failed: 0 };

/**
 * Loads the user's documents for the current search/status filter and keeps them fresh.
 * Polls only while documents are moving through processing and the pipeline is available.
 */
export function useDocuments({ q, status, ingestionAvailable }) {
  const [state, setState] = useState({
    items: [],
    counts: EMPTY_COUNTS,
    storageBytes: 0,
    loading: true,
    error: null,
    isDemo: false,
  });
  const controllerRef = useRef(null);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const data = await api.listDocuments({ q, status, signal: controller.signal });
        setState({
          items: data.items,
          counts: data.counts ?? EMPTY_COUNTS,
          storageBytes: data.storageBytes ?? 0,
          loading: false,
          error: null,
          isDemo: Boolean(data.isDemo),
        });
      } catch (err) {
        if (isCanceled(err)) return;
        setState((s) => ({ ...s, loading: false, error: err.message ?? "Could not load documents." }));
      }
    },
    [q, status],
  );

  useEffect(() => {
    load();
    return () => controllerRef.current?.abort();
  }, [load]);

  const inFlight = state.items.some((d) => d.status === "processing" || d.status === "uploaded");
  useEffect(() => {
    if (!ingestionAvailable || !inFlight) return;
    const t = setInterval(() => load({ silent: true }), POLL_MS);
    return () => clearInterval(t);
  }, [ingestionAvailable, inFlight, load]);

  /** Apply a local change right away (after a successful mutation) without refetching. */
  const patchItem = useCallback((doc) => {
    setState((s) => ({ ...s, items: s.items.map((d) => (d.id === doc.id ? { ...d, ...doc } : d)) }));
  }, []);

  const removeItem = useCallback((id) => {
    setState((s) => {
      const target = s.items.find((d) => d.id === id);
      if (!target) return s;
      return {
        ...s,
        items: s.items.filter((d) => d.id !== id),
        counts: { ...s.counts, all: s.counts.all - 1, [target.status]: s.counts[target.status] - 1 },
        storageBytes: s.storageBytes - target.sizeBytes,
      };
    });
  }, []);

  return { ...state, reload: load, patchItem, removeItem };
}
