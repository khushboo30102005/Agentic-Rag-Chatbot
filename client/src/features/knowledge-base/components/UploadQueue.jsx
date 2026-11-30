import { AlertCircle, CheckCircle2, RotateCcw, X } from "lucide-react";
import { IconButton } from "../../../components/ui/Button";
import { formatBytes } from "../../../lib/format";
import { fileExtension } from "../../../config/files";
import { FileTypeBadge } from "./FileTypeBadge";

export function UploadQueue({ items, onCancel, onRetry, onDismiss, onClearFinished }) {
  if (items.length === 0) return null;
  const active = items.filter((x) => x.status === "uploading" || x.status === "queued").length;
  const finished = items.length - active;

  return (
    <section aria-label="Uploads" className="rounded-lg border border-line bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <p className="text-[0.8125rem] font-medium text-ink">
          {active > 0 ? `Uploading ${active} file${active === 1 ? "" : "s"}…` : "Uploads"}
        </p>
        {finished > 0 && (
          <button
            type="button"
            onClick={onClearFinished}
            className="rounded px-1.5 py-0.5 text-xs text-ink-muted hover:bg-subtle hover:text-ink"
          >
            Clear finished
          </button>
        )}
      </div>
      <ul className="scroll-quiet max-h-72 divide-y divide-line overflow-y-auto">
        {items.map((item) => (
          <UploadRow key={item.id} item={item} onCancel={onCancel} onRetry={onRetry} onDismiss={onDismiss} />
        ))}
      </ul>
    </section>
  );
}

function UploadRow({ item, onCancel, onRetry, onDismiss }) {
  const { file, status, progress, error } = item;
  const type = fileExtension(file.name).slice(1).replace("markdown", "md");
  const pct = Math.round(progress * 100);

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <FileTypeBadge type={type} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-[0.8125rem] font-medium text-ink">{file.name}</p>
          <span className="shrink-0 text-xs tabular-nums text-ink-faint">
            {status === "uploading" ? `${pct}%` : formatBytes(file.size)}
          </span>
        </div>

        {status === "uploading" || status === "queued" ? (
          <div
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-subtle"
            role="progressbar"
            aria-label={`Uploading ${file.name}`}
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-accent-500 transition-[width] duration-200" style={{ width: `${status === "queued" ? 0 : pct}%` }} />
          </div>
        ) : (
          <p className="mt-0.5 flex items-center gap-1.5 text-xs">
            {status === "done" && (
              <>
                <CheckCircle2 className="size-3.5 text-success-600" strokeWidth={1.75} />
                <span className="text-ink-muted">Uploaded</span>
              </>
            )}
            {status === "error" && (
              <>
                <AlertCircle className="size-3.5 shrink-0 text-danger-600" strokeWidth={1.75} />
                <span className="text-danger-600">{error}</span>
              </>
            )}
            {status === "canceled" && <span className="text-ink-muted">Cancelled</span>}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center">
        {(status === "error" || status === "canceled") && !item.rejected && (
          <IconButton label={`Retry ${file.name}`} onClick={() => onRetry(item.id)}>
            <RotateCcw className="size-3.5" strokeWidth={1.75} />
          </IconButton>
        )}
        {status === "uploading" || status === "queued" ? (
          <IconButton label={`Cancel ${file.name}`} onClick={() => (status === "queued" ? onDismiss(item.id) : onCancel(item.id))}>
            <X className="size-4" strokeWidth={1.75} />
          </IconButton>
        ) : (
          <IconButton label={`Dismiss ${file.name}`} onClick={() => onDismiss(item.id)}>
            <X className="size-4" strokeWidth={1.75} />
          </IconButton>
        )}
      </div>
    </li>
  );
}
