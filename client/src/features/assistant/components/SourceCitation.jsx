import { forwardRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { FileTypeBadge } from "../../knowledge-base/components/FileTypeBadge";
import { cn } from "../../../lib/cn";

/**
 * One retrieved source, numbered to match the [n] markers in the answer. Clicking it opens the
 * document. `highlighted` flashes the card when its marker is clicked.
 */
export const SourceCitation = forwardRef(function SourceCitation({ index, source, onOpen, highlighted }, ref) {
  const where = source.location ?? (source.page != null ? `p. ${source.page}` : null);
  return (
    <li ref={ref} className="min-w-0">
      <button
        type="button"
        onClick={() => onOpen?.(source)}
        className={cn(
          "group flex w-full items-start gap-2.5 rounded-md border bg-surface p-2.5 text-left transition-[border-color,box-shadow] duration-300",
          highlighted ? "border-accent-400 ring-3 ring-accent-100" : "border-line hover:border-line-strong",
        )}
      >
        <span className="flex size-5 shrink-0 items-center justify-center rounded bg-accent-50 font-mono text-2xs font-medium text-accent-700">
          {index}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-xs font-medium text-ink">
            <FileTypeBadge type={source.fileType} size="xs" />
            <span className="truncate">{source.documentName}</span>
            {where && <span className="shrink-0 font-normal text-ink-faint">· {where}</span>}
            <ArrowUpRight className="ml-auto size-3.5 shrink-0 text-ink-faint opacity-0 transition-opacity group-hover:opacity-100" />
          </span>
          {source.snippet && (
            <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-ink-muted">{source.snippet}</span>
          )}
        </span>
      </button>
    </li>
  );
});
