import { cn } from "../../../lib/cn";

export const STATUS_META = {
  uploaded: { label: "Uploaded", dot: "bg-ink-faint", tone: "text-ink-muted bg-subtle border-line" },
  processing: { label: "Processing", dot: "bg-accent-500 animate-pulse", tone: "text-accent-700 bg-accent-50 border-accent-100" },
  indexed: { label: "Indexed", dot: "bg-success-600", tone: "text-success-600 bg-success-50 border-success-600/15" },
  failed: { label: "Failed", dot: "bg-danger-600", tone: "text-danger-600 bg-danger-50 border-danger-600/15" },
};

/** Status pill. `hint` adds a native tooltip, e.g. why a document is still waiting. */
export function DocumentStatus({ status, hint }) {
  const meta = STATUS_META[status] ?? STATUS_META.uploaded;
  return (
    <span
      title={hint}
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-xs font-medium whitespace-nowrap",
        meta.tone,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
