import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { FileTypeBadge, fileTypeLabel } from "./FileTypeBadge";
import { DocumentStatus } from "./DocumentStatus";
import { DocumentActions } from "./DocumentActions";
import { formatBytes, formatDate, formatRelative, formatDateTime } from "../../../lib/format";
import { cn } from "../../../lib/cn";

const COLUMNS = [
  { key: "name", label: "Document name", sortable: true },
  { key: "fileType", label: "Type", sortable: true, className: "w-24" },
  { key: "sizeBytes", label: "Size", sortable: true, className: "w-28", align: "right" },
  { key: "createdAt", label: "Uploaded", sortable: true, className: "w-40" },
  { key: "status", label: "Status", sortable: true, className: "w-36" },
];

const STATUS_ORDER = { failed: 0, processing: 1, uploaded: 2, indexed: 3 };

function compare(a, b, key) {
  if (key === "sizeBytes") return a.sizeBytes - b.sizeBytes;
  if (key === "createdAt") return a.createdAt.localeCompare(b.createdAt);
  if (key === "status") return STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
  return String(a[key]).localeCompare(String(b[key]), undefined, { sensitivity: "base", numeric: true });
}

export function DocumentTable({ documents, ingestionAvailable, onAction }) {
  const [sort, setSort] = useState({ key: "createdAt", dir: "desc" });

  const sorted = useMemo(() => {
    const out = [...documents].sort((a, b) => compare(a, b, sort.key));
    return sort.dir === "desc" ? out.reverse() : out;
  }, [documents, sort]);

  const toggleSort = (key) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : s.key === key ? "asc" : key === "createdAt" || key === "sizeBytes" ? "desc" : "asc" }));

  const waitingHint = ingestionAvailable
    ? "Queued for processing"
    : "Stored safely. It will be indexed once document processing is connected.";

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
      {/* Desktop / tablet table */}
      <table className="hidden w-full table-fixed text-left md:table">
        <caption className="sr-only">Documents in your knowledge base</caption>
        <thead className="border-b border-line bg-subtle/60">
          <tr>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                scope="col"
                aria-sort={sort.key === col.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                className={cn(
                  "h-10 px-4 text-xs font-medium text-ink-muted",
                  col.className,
                  col.key === "fileType" && "hidden lg:table-cell",
                  col.align === "right" && "text-right",
                )}
              >
                <button
                  type="button"
                  onClick={() => toggleSort(col.key)}
                  className={cn(
                    "-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-ink",
                    sort.key === col.key && "text-ink",
                  )}
                >
                  {col.label}
                  {sort.key === col.key ? (
                    sort.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />
                  ) : (
                    <ChevronsUpDown className="size-3 opacity-40" />
                  )}
                </button>
              </th>
            ))}
            <th scope="col" className="h-10 w-14 px-4">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {sorted.map((doc) => (
            <tr key={doc.id} className="group transition-colors hover:bg-canvas">
              <td className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileTypeBadge type={doc.fileType} />
                  <button
                    type="button"
                    onClick={() => onAction("preview", doc)}
                    className="min-w-0 truncate text-left text-[0.8125rem] font-medium text-ink hover:text-accent-700 hover:underline hover:underline-offset-2"
                    title={doc.name}
                  >
                    {doc.name}
                  </button>
                </div>
              </td>
              <td className="hidden px-4 py-3 text-[0.8125rem] text-ink-muted lg:table-cell">{fileTypeLabel(doc.fileType)}</td>
              <td className="px-4 py-3 text-right text-[0.8125rem] tabular-nums text-ink-muted">{formatBytes(doc.sizeBytes)}</td>
              <td className="px-4 py-3 text-[0.8125rem] text-ink-muted">
                <time dateTime={doc.createdAt} title={formatDateTime(doc.createdAt)}>
                  {formatRelative(doc.createdAt)}
                </time>
              </td>
              <td className="px-4 py-3">
                <DocumentStatus
                  status={doc.status}
                  hint={doc.status === "uploaded" ? waitingHint : doc.status === "failed" ? doc.processing?.error : undefined}
                />
              </td>
              <td className="px-4 py-3 text-right">
                <DocumentActions document={doc} ingestionAvailable={ingestionAvailable} onAction={onAction} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile list */}
      <ul className="divide-y divide-line md:hidden" aria-label="Documents">
        {sorted.map((doc) => (
          <li key={doc.id} className="flex items-start gap-3 px-4 py-3.5">
            <FileTypeBadge type={doc.fileType} />
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onAction("preview", doc)}
                className="block max-w-full truncate text-left text-[0.8125rem] font-medium text-ink"
              >
                {doc.name}
              </button>
              <p className="mt-0.5 text-xs text-ink-muted">
                {formatBytes(doc.sizeBytes)} · {formatDate(doc.createdAt)}
              </p>
              <div className="mt-2">
                <DocumentStatus status={doc.status} />
              </div>
            </div>
            <DocumentActions document={doc} ingestionAvailable={ingestionAvailable} onAction={onAction} />
          </li>
        ))}
      </ul>
    </div>
  );
}
