import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink } from "react-router";
import { MessagesSquare, MoreHorizontal, Pencil, SquarePen, Trash2 } from "lucide-react";
import { Menu } from "../../../components/ui/Menu";
import { Button } from "../../../components/ui/Button";
import { cn } from "../../../lib/cn";

const DAY = 86_400_000;

function groupByDate(conversations) {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const groups = [
    { label: "Today", test: (t) => t >= startOfToday },
    { label: "Yesterday", test: (t) => t >= startOfToday - DAY },
    { label: "Previous 7 days", test: (t) => t >= startOfToday - 7 * DAY },
    { label: "Previous 30 days", test: (t) => t >= startOfToday - 30 * DAY },
    { label: "Older", test: () => true },
  ].map((g) => ({ ...g, items: [] }));
  for (const c of conversations) {
    const t = new Date(c.lastMessageAt).getTime();
    groups.find((g) => g.test(t)).items.push(c);
  }
  return groups.filter((g) => g.items.length);
}

/**
 * Conversation history. Used in the desktop side column and in the mobile history drawer.
 */
export function ConversationList({ conversations, loading, error, activeId, onNew, onRename, onDelete, onNavigate }) {
  const groups = useMemo(() => groupByDate(conversations), [conversations]);
  const [editingId, setEditingId] = useState(null);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-4">
        <h2 className="px-1 text-2xs font-medium uppercase tracking-[0.08em] text-ink-faint">Conversations</h2>
        <Button size="sm" variant="ghost" onClick={onNew} className="h-7 px-2" aria-label="New conversation">
          <SquarePen className="size-3.5" strokeWidth={1.75} />
          New
        </Button>
      </div>

      <nav aria-label="Conversation history" className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {loading ? (
          <div className="space-y-1.5 px-1 pt-1" aria-busy="true" aria-label="Loading conversations">
            {[70, 55, 80, 45].map((w) => (
              <div key={w} className="h-7 animate-pulse rounded-md bg-subtle" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : error ? (
          <p className="px-2 pt-2 text-xs text-danger-600">{error}</p>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center px-4 pt-8 text-center">
            <MessagesSquare className="mb-2 size-5 text-ink-faint" strokeWidth={1.5} />
            <p className="text-xs leading-relaxed text-ink-muted">Your conversations will appear here.</p>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.label} className="mt-3 first:mt-1">
              <h3 className="px-2 pb-1 text-2xs font-medium text-ink-faint">{g.label}</h3>
              <ul className="space-y-px">
                {g.items.map((c) => (
                  <ConversationItem
                    key={c.id}
                    conversation={c}
                    active={c.id === activeId}
                    editing={editingId === c.id}
                    onStartRename={() => setEditingId(c.id)}
                    onFinishRename={async (title) => {
                      setEditingId(null);
                      if (title && title !== c.title) await onRename(c, title);
                    }}
                    onDelete={() => onDelete(c)}
                    onNavigate={onNavigate}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </nav>
    </div>
  );
}

function ConversationItem({ conversation: c, active, editing, onStartRename, onFinishRename, onDelete, onNavigate }) {
  const inputRef = useRef(null);
  const finished = useRef(false); // Enter and the following blur must not both submit
  useEffect(() => {
    if (editing) {
      finished.current = false;
      inputRef.current?.select();
    }
  }, [editing]);
  const finish = (title) => {
    if (finished.current) return;
    finished.current = true;
    onFinishRename(title);
  };

  if (editing) {
    return (
      <li>
        <input
          ref={inputRef}
          defaultValue={c.title}
          maxLength={120}
          aria-label="Conversation title"
          onKeyDown={(e) => {
            if (e.key === "Enter") finish(e.currentTarget.value.trim());
            if (e.key === "Escape") finish(null);
          }}
          onBlur={(e) => finish(e.currentTarget.value.trim())}
          className="h-8 w-full rounded-md border border-accent-400 bg-surface px-2 text-[0.8125rem] outline-none ring-3 ring-accent-100"
        />
      </li>
    );
  }

  return (
    <li className="group relative">
      <NavLink
        to={`/assistant/${c.id}`}
        onClick={onNavigate}
        title={c.title}
        className={cn(
          "flex h-8 items-center rounded-md pl-2 pr-8 text-[0.8125rem] transition-colors",
          active ? "bg-accent-50 font-medium text-accent-700" : "text-ink-muted hover:bg-subtle hover:text-ink",
        )}
      >
        <span className="truncate">{c.title}</span>
      </NavLink>
      <div
        className={cn(
          "absolute right-1 top-1/2 -translate-y-1/2 transition-opacity focus-within:opacity-100 group-hover:opacity-100",
          active ? "opacity-100" : "opacity-0 [@media(hover:none)]:opacity-100",
        )}
      >
        <Menu
          label={`Options for ${c.title}`}
          trigger={(props) => (
            <button
              {...props}
              type="button"
              className="flex size-6 items-center justify-center rounded text-ink-faint hover:bg-line hover:text-ink aria-expanded:bg-line aria-expanded:text-ink"
            >
              <MoreHorizontal className="size-3.5" />
            </button>
          )}
          items={[
            { label: "Rename", icon: Pencil, onSelect: onStartRename },
            { label: "Delete", icon: Trash2, danger: true, onSelect: onDelete },
          ]}
        />
      </div>
    </li>
  );
}
