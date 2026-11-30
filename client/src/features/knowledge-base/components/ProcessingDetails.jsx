import { AlertCircle, Check, Circle, Loader2 } from "lucide-react";
import { DocumentStatus } from "./DocumentStatus";
import { formatBytes, formatDateTime, formatNumber } from "../../../lib/format";
import { fileTypeLabel } from "./FileTypeBadge";
import { cn } from "../../../lib/cn";

const STAGES = [
  { key: "validate", label: "Validate file" },
  { key: "extract", label: "Extract text" },
  { key: "clean", label: "Clean and normalise" },
  { key: "chunk", label: "Split into chunks" },
  { key: "embed", label: "Generate embeddings" },
  { key: "store", label: "Store in vector index" },
];

/** Derive each pipeline stage's state from the document's status and current stage. */
function stageStates(doc) {
  const current = STAGES.findIndex((s) => s.key === doc.processing?.stage);
  return STAGES.map((s, i) => {
    if (doc.status === "indexed") return "done";
    if (doc.status === "uploaded") return i === 0 ? "done" : "pending"; // server validated on upload
    if (i < current) return "done";
    if (i === current) return doc.status === "failed" ? "failed" : "active";
    return "pending";
  });
}

export function ProcessingDetails({ document: doc, ingestionAvailable }) {
  const states = stageStates(doc);
  const p = doc.processing ?? {};

  return (
    <div className="space-y-6">
      {doc.status === "failed" && p.error && (
        <div className="flex gap-3 rounded-lg border border-danger-600/20 bg-danger-50 p-3 text-[0.8125rem] text-danger-600">
          <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
          <div>
            <p className="font-medium">Processing failed</p>
            <p className="mt-0.5 leading-relaxed">{p.error}</p>
          </div>
        </div>
      )}

      {doc.status === "uploaded" && !ingestionAvailable && (
        <div className="rounded-lg border border-line bg-subtle p-3 text-[0.8125rem] leading-relaxed text-ink-muted">
          This file passed validation and is stored securely. Text extraction and indexing will run once document
          processing is connected, and nothing needs to be re-uploaded.
        </div>
      )}

      <section>
        <h3 className="mb-3 text-2xs font-medium uppercase tracking-[0.08em] text-ink-faint">Pipeline</h3>
        <ol className="space-y-0">
          {STAGES.map((stage, i) => {
            const state = states[i];
            return (
              <li key={stage.key} className="relative flex gap-3 pb-4 last:pb-0">
                {i < STAGES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={cn("absolute left-[9px] top-5 h-[calc(100%-12px)] w-px", state === "done" ? "bg-success-600/40" : "bg-line")}
                  />
                )}
                <StageIcon state={state} />
                <div className="flex flex-1 items-baseline justify-between gap-2">
                  <span className={cn("text-[0.8125rem]", state === "pending" ? "text-ink-faint" : "text-ink")}>
                    {stage.label}
                  </span>
                  <span className="sr-only">{state}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <h3 className="mb-2 text-2xs font-medium uppercase tracking-[0.08em] text-ink-faint">Details</h3>
        <dl className="divide-y divide-line rounded-lg border border-line text-[0.8125rem]">
          <Row label="Status">
            <DocumentStatus status={doc.status} />
          </Row>
          <Row label="File type">{fileTypeLabel(doc.fileType)}</Row>
          <Row label="Size">{formatBytes(doc.sizeBytes)}</Row>
          {doc.originalName && doc.originalName !== doc.name && <Row label="Original name">{doc.originalName}</Row>}
          <Row label="Uploaded">{formatDateTime(doc.createdAt)}</Row>
          {p.completedAt && <Row label="Last processed">{formatDateTime(p.completedAt)}</Row>}
          {p.chunkCount != null && <Row label="Chunks">{formatNumber(p.chunkCount)}</Row>}
          {p.characterCount != null && <Row label="Characters extracted">{formatNumber(p.characterCount)}</Row>}
          {p.attempts > 0 && <Row label="Processing attempts">{p.attempts}</Row>}
        </dl>
      </section>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-2.5">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right text-ink">{children}</dd>
    </div>
  );
}

function StageIcon({ state }) {
  const base = "relative z-10 flex size-[19px] shrink-0 items-center justify-center rounded-full";
  if (state === "done")
    return (
      <span className={cn(base, "bg-success-600 text-white")}>
        <Check className="size-3" strokeWidth={2.5} />
      </span>
    );
  if (state === "active")
    return (
      <span className={cn(base, "bg-accent-50 text-accent-600")}>
        <Loader2 className="size-3 animate-spin" strokeWidth={2.5} />
      </span>
    );
  if (state === "failed")
    return (
      <span className={cn(base, "bg-danger-600 text-white")}>
        <AlertCircle className="size-3" strokeWidth={2.5} />
      </span>
    );
  return (
    <span className={cn(base, "bg-surface text-line-strong")}>
      <Circle className="size-[19px]" strokeWidth={1.5} />
    </span>
  );
}
