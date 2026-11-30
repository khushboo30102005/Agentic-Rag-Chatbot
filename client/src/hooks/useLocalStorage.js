import { useCallback, useState } from "react";

/** UI preferences only (e.g. sidebar collapsed). Never store tokens or user data here. */
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : JSON.parse(raw);
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (next) => {
      setValue((prev) => {
        const v = typeof next === "function" ? next(prev) : next;
        try {
          localStorage.setItem(key, JSON.stringify(v));
        } catch {
          /* storage unavailable — keep in memory */
        }
        return v;
      });
    },
    [key],
  );
  return [value, set];
}
