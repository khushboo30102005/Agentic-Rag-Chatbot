import { Eye, Info, MoreHorizontal, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { Menu } from "../../../components/ui/Menu";

/**
 * Per-document action menu. `ingestionAvailable` gates Reprocess: it is shown disabled,
 * with an explanation, until the processing pipeline exists.
 */
export function DocumentActions({ document, ingestionAvailable, onAction }) {
  const reprocessBlocked = !ingestionAvailable || document.status === "processing";
  return (
    <Menu
      label={`Actions for ${document.name}`}
      trigger={(props) => (
        <button
          {...props}
          type="button"
          className="inline-flex size-8 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-subtle hover:text-ink aria-expanded:bg-subtle aria-expanded:text-ink"
        >
          <MoreHorizontal className="size-4" />
        </button>
      )}
      items={[
        { label: "Preview", icon: Eye, onSelect: () => onAction("preview", document) },
        { label: "Processing details", icon: Info, onSelect: () => onAction("details", document) },
        { label: "Rename", icon: Pencil, onSelect: () => onAction("rename", document) },
        {
          label: "Reprocess",
          icon: RefreshCw,
          disabled: reprocessBlocked,
          hint: !ingestionAvailable ? "Available once document processing is connected" : "Already processing",
          onSelect: () => onAction("reprocess", document),
        },
        "separator",
        { label: "Delete", icon: Trash2, danger: true, onSelect: () => onAction("delete", document) },
      ]}
    />
  );
}
