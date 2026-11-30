import { Dialog } from "../../../components/ui/Dialog";
import { DocumentPreview } from "./DocumentPreview";
import { ProcessingDetails } from "./ProcessingDetails";
import { cn } from "../../../lib/cn";

const TABS = [
  { id: "preview", label: "Preview" },
  { id: "details", label: "Processing details" },
];

/** Side panel with the document preview and its processing details. */
export function DocumentDrawer({ document, tab, onTabChange, onClose, ingestionAvailable }) {
  return (
    <Dialog
      open={!!document}
      onClose={onClose}
      variant="drawer"
      title={document?.name ?? ""}
      description={document ? `${document.fileType.toUpperCase()} document` : undefined}
    >
      {document && (
        <>
          <div role="tablist" aria-label="Document views" className="-mx-5 -mt-4 mb-5 flex gap-4 border-b border-line px-5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                onClick={() => onTabChange(t.id)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    const next = TABS[(TABS.findIndex((x) => x.id === tab) + 1) % TABS.length].id;
                    onTabChange(next);
                    requestAnimationFrame(() => window.document.getElementById(`tab-${next}`)?.focus());
                  }
                }}
                tabIndex={tab === t.id ? 0 : -1}
                className={cn(
                  "-mb-px border-b-2 py-3 text-[0.8125rem] font-medium transition-colors",
                  tab === t.id ? "border-accent-600 text-ink" : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === "preview" ? (
              <DocumentPreview document={document} />
            ) : (
              <ProcessingDetails document={document} ingestionAvailable={ingestionAvailable} />
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
