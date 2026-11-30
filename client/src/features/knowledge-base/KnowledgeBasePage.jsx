import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { FlaskConical, Info, Plus, RotateCcw, Search, X } from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Button } from "../../components/ui/Button";
import { useToast } from "../../components/ui/Toast";
import { useCapabilities } from "../../hooks/useCapabilities";
import { useDocuments } from "./hooks/useDocuments";
import { useUploadQueue } from "./hooks/useUploadQueue";
import { DocumentUpload } from "./components/DocumentUpload";
import { UploadQueue } from "./components/UploadQueue";
import { DocumentTable } from "./components/DocumentTable";
import { DocumentDrawer } from "./components/DocumentDrawer";
import { RenameDialog } from "./components/RenameDialog";
import { DeleteDialog } from "./components/DeleteDialog";
import * as api from "../../services/documentService";
import { ACCEPTED_EXTENSIONS, MAX_FILE_SIZE_BYTES } from "../../config/files";
import { formatBytes } from "../../lib/format";
import { cn } from "../../lib/cn";

const STATUS_TABS = [
  { id: "", label: "All", countKey: "all" },
  { id: "indexed", label: "Indexed" },
  { id: "processing", label: "Processing" },
  { id: "uploaded", label: "Uploaded" },
  { id: "failed", label: "Failed" },
];

const DEFAULT_LIMITS = { acceptedExtensions: ACCEPTED_EXTENSIONS, maxUploadBytes: MAX_FILE_SIZE_BYTES };

export default function KnowledgeBasePage() {
  const toast = useToast();
  const caps = useCapabilities();
  const ingestionAvailable = Boolean(caps?.features?.ingestion);
  const limits = caps?.limits ?? DEFAULT_LIMITS;

  // URL is the source of truth for search + status, so the top search bar and links work.
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const status = params.get("status") ?? "";
  const [searchDraft, setSearchDraft] = useState(q);
  useEffect(() => setSearchDraft(q), [q]);

  const setParam = useCallback(
    (key, value) =>
      setParams(
        (p) => {
          const next = new URLSearchParams(p);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  // Debounce typing into the URL.
  useEffect(() => {
    if (searchDraft.trim() === q) return;
    const t = setTimeout(() => setParam("q", searchDraft.trim()), 250);
    return () => clearTimeout(t);
  }, [searchDraft, q, setParam]);

  const docs = useDocuments({ q, status: status || undefined, ingestionAvailable });
  const { reload } = docs;

  const queue = useUploadQueue({
    limits,
    onUploaded: () => reload({ silent: true }),
  });

  const [showUpload, setShowUpload] = useState(false);
  const [drawer, setDrawer] = useState(null); // { id, tab }
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const hasAnyDocuments = docs.counts.all > 0;
  const isFiltered = Boolean(q || status);
  const uploadOpen = showUpload || (!docs.loading && !docs.error && !hasAnyDocuments);

  // Keep the drawer showing the freshest copy of its document (status updates while polling).
  const drawerDoc = useMemo(() => docs.items.find((d) => d.id === drawer?.id) ?? null, [docs.items, drawer]);

  const handleFiles = (files) => {
    queue.addFiles(files);
    setShowUpload(false);
  };

  const onAction = async (action, doc) => {
    if (action === "preview" || action === "details") setDrawer({ id: doc.id, tab: action });
    else if (action === "rename") setRenaming(doc);
    else if (action === "delete") setDeleting(doc);
    else if (action === "reprocess") {
      try {
        docs.patchItem(await api.reprocessDocument(doc.id));
        toast.info(`Reprocessing ${doc.name}`);
      } catch (err) {
        toast.error(err.message);
      }
    }
  };

  const submitRename = async (doc, name) => {
    const updated = await api.renameDocument(doc.id, name);
    docs.patchItem(updated);
    setRenaming(null);
    toast.success(`Renamed to ${updated.name}`);
  };

  const confirmDelete = async (doc) => {
    await api.deleteDocument(doc.id);
    docs.removeItem(doc.id);
    if (drawer?.id === doc.id) setDrawer(null);
    setDeleting(null);
    toast.success(`Deleted ${doc.name}`);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
      <PageHeader
        title="Knowledge Base"
        description="Upload and manage the documents your assistant answers from."
        actions={
          hasAnyDocuments && (
            <Button variant="primary" onClick={() => setShowUpload((s) => !s)} aria-expanded={uploadOpen}>
              {uploadOpen ? <X className="size-4" strokeWidth={2} /> : <Plus className="size-4" strokeWidth={2} />}
              {uploadOpen ? "Close" : "Upload documents"}
            </Button>
          )
        }
      />

      <div className="space-y-4">
        {docs.isDemo && (
          <Notice icon={FlaskConical} tone="warning">
            <strong className="font-medium">Demo data.</strong> Documents on this page are simulated in the browser
            (VITE_MOCK_SERVICES includes “documents”). Nothing is stored.
          </Notice>
        )}
        {caps && !ingestionAvailable && !docs.isDemo && hasAnyDocuments && (
          <Notice icon={Info}>
            Document processing isn’t connected yet. Uploaded files are validated and stored securely, and they’ll be
            indexed automatically once the processing pipeline is enabled.
          </Notice>
        )}

        {uploadOpen && <DocumentUpload onFiles={handleFiles} limits={limits} compact={hasAnyDocuments} />}

        <UploadQueue
          items={queue.items}
          onCancel={queue.cancel}
          onRetry={queue.retry}
          onDismiss={queue.dismiss}
          onClearFinished={queue.clearFinished}
        />

        {(hasAnyDocuments || isFiltered) && (
          <div className="flex flex-col gap-3 pt-2 lg:flex-row lg:items-center lg:justify-between">
            <div role="tablist" aria-label="Filter by status" className="scroll-quiet -mx-1 flex gap-1 overflow-x-auto px-1">
              {STATUS_TABS.map((t) => {
                const count = docs.counts[t.countKey ?? t.id] ?? 0;
                const active = status === t.id;
                return (
                  <button
                    key={t.id || "all"}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setParam("status", t.id)}
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-2 rounded-md px-3 text-[0.8125rem] font-medium transition-colors",
                      active ? "bg-surface text-ink shadow-card ring-1 ring-line" : "text-ink-muted hover:bg-subtle hover:text-ink",
                    )}
                  >
                    {t.label}
                    <span className={cn("rounded px-1.5 text-2xs tabular-nums", active ? "bg-accent-50 text-accent-700" : "bg-subtle text-ink-faint")}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-xs whitespace-nowrap text-ink-faint sm:inline">
                {formatBytes(docs.storageBytes)} stored
              </span>
              <div className="relative w-full lg:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint" strokeWidth={1.75} />
                <label htmlFor="doc-search" className="sr-only">
                  Filter documents by name
                </label>
                <input
                  id="doc-search"
                  type="search"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  placeholder="Filter by name…"
                  className="h-8 w-full rounded-md border border-line bg-surface pl-8 pr-3 text-[0.8125rem] outline-none placeholder:text-ink-faint focus:border-accent-400 focus:ring-3 focus:ring-accent-100"
                />
              </div>
            </div>
          </div>
        )}

        {docs.error ? (
          <div className="flex flex-col items-center rounded-lg border border-line bg-surface px-6 py-12 text-center">
            <p className="text-sm font-medium text-ink">Couldn’t load your documents</p>
            <p className="mt-1 text-[0.8125rem] text-ink-muted">{docs.error}</p>
            <Button size="sm" className="mt-4" onClick={() => reload()}>
              <RotateCcw className="size-3.5" /> Try again
            </Button>
          </div>
        ) : docs.loading && docs.items.length === 0 ? (
          <TableSkeleton />
        ) : docs.items.length > 0 ? (
          <DocumentTable documents={docs.items} ingestionAvailable={ingestionAvailable} onAction={onAction} />
        ) : isFiltered ? (
          <div className="rounded-lg border border-line bg-surface px-6 py-12 text-center">
            <p className="text-sm font-medium text-ink">No matching documents</p>
            <p className="mt-1 text-[0.8125rem] text-ink-muted">
              {q ? <>Nothing matches “{q}”{status && " with this status"}.</> : "No documents have this status."}
            </p>
            <Button
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearchDraft("");
                setParams({}, { replace: true });
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : null}
      </div>

      <DocumentDrawer
        document={drawerDoc}
        tab={drawer?.tab ?? "preview"}
        onTabChange={(tab) => setDrawer((d) => ({ ...d, tab }))}
        onClose={() => setDrawer(null)}
        ingestionAvailable={ingestionAvailable}
      />
      <RenameDialog document={renaming} onClose={() => setRenaming(null)} onSubmit={submitRename} />
      <DeleteDialog document={deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} />
    </div>
  );
}

function Notice({ icon: Icon, tone = "info", children }) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-[0.8125rem] leading-relaxed",
        tone === "warning" ? "border-warning-600/20 bg-warning-50 text-warning-600" : "border-line bg-surface text-ink-muted",
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", tone === "info" && "text-accent-600")} strokeWidth={1.75} />
      <p>{children}</p>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface" aria-busy="true" aria-label="Loading documents">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-line px-4 py-3.5 last:border-0">
          <div className="h-8 w-10 animate-pulse rounded-md bg-subtle" />
          <div className="h-3 flex-1 animate-pulse rounded bg-subtle" style={{ maxWidth: `${55 - i * 8}%` }} />
          <div className="ml-auto h-6 w-20 animate-pulse rounded-md bg-subtle" />
        </div>
      ))}
    </div>
  );
}
