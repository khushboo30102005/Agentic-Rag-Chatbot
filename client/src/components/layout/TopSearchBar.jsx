import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Menu, Search } from "lucide-react";
import { IconButton } from "../ui/Button";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

/**
 * Global knowledge-base search. Submitting routes to the Knowledge Base page with ?q=,
 * where document search results are rendered (Phase 2–3).
 * Shortcut: Ctrl/⌘ + K focuses the field.
 */
export function TopSearchBar({ onOpenNav }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) navigate(`/knowledge-base?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:px-8">
      <IconButton label="Open navigation" onClick={onOpenNav} className="lg:hidden">
        <Menu className="size-5" strokeWidth={1.75} />
      </IconButton>

      <form role="search" onSubmit={onSubmit} className="w-full max-w-xl">
        <label htmlFor="global-search" className="sr-only">
          Search in your knowledge base
        </label>
        <div className="group relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint transition-colors group-focus-within:text-accent-600"
            strokeWidth={1.75}
          />
          <input
            ref={inputRef}
            id="global-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search in your knowledge base..."
            autoComplete="off"
            className="h-9 w-full rounded-md border border-line bg-surface pl-9 pr-16 text-sm text-ink shadow-card outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-ink-faint hover:border-line-strong focus:border-accent-400 focus:ring-3 focus:ring-accent-100 [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-subtle px-1.5 py-px font-mono text-2xs text-ink-faint sm:block">
            {isMac ? "⌘ K" : "Ctrl K"}
          </kbd>
        </div>
      </form>
    </header>
  );
}
