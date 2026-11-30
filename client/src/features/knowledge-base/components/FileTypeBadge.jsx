import { FILE_TYPE_META } from "../../../config/files";
import { cn } from "../../../lib/cn";

export function FileTypeBadge({ type, size = "md" }) {
  const meta = FILE_TYPE_META[type] ?? { label: type?.toUpperCase() ?? "FILE", tone: "text-ink-muted bg-subtle" };
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md font-mono font-medium tracking-tight",
        { md: "h-8 w-10 text-[0.625rem]", sm: "h-6 w-8 text-[0.5625rem]", xs: "h-4 w-7 rounded-sm text-[0.5rem]" }[size],
        meta.tone,
      )}
    >
      {meta.label}
    </span>
  );
}

export function fileTypeLabel(type) {
  return FILE_TYPE_META[type]?.label ?? type?.toUpperCase() ?? "File";
}
