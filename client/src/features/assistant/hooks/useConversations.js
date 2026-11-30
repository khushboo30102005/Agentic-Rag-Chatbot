import { useCallback, useEffect, useState } from "react";
import * as api from "../../../services/conversationService";

/** The user's conversation list (most recent first) plus rename/delete. */
export function useConversations() {
  const [state, setState] = useState({ items: [], loading: true, error: null });

  const reload = useCallback(async () => {
    try {
      const { items } = await api.listConversations();
      setState({ items, loading: false, error: null });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message ?? "Could not load conversations." }));
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const rename = useCallback(async (id, title) => {
    const updated = await api.renameConversation(id, title);
    setState((s) => ({ ...s, items: s.items.map((c) => (c.id === id ? { ...c, ...updated } : c)) }));
    return updated;
  }, []);

  const remove = useCallback(async (id) => {
    await api.deleteConversation(id);
    setState((s) => ({ ...s, items: s.items.filter((c) => c.id !== id) }));
  }, []);

  return { ...state, reload, rename, remove };
}
