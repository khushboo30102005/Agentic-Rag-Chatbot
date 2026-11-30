import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { formatBytes } from "../../../lib/format";
import { cn } from "../../../lib/cn";

/** Drag-and-drop zone with a browse fallback. Validation happens in the upload queue. */
export function DocumentUpload({ onFiles, limits, compact = false }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);
  const depth = useRef(0); // dragenter/leave fire for children; count to avoid flicker

  const extensions = limits.acceptedExtensions.filter((e) => e !== ".markdown");

  const onDrop = (e) => {
    e.preventDefault();
    depth.current = 0;
    setDragging(false);
    if (e.dataTransfer.files?.length) onFiles(e.dataTransfer.files);
  };

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        depth.current++;
        setDragging(true);
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      className={cn(
        "relative flex flex-col items-center justify-center rounded-lg border border-dashed text-center transition-colors duration-150",
        compact ? "px-6 py-8" : "px-6 py-12",
        dragging ? "border-accent-500 bg-accent-50" : "border-line-strong bg-surface hover:border-accent-200",
      )}
    >
      <span
        className={cn(
          "mb-4 flex size-10 items-center justify-center rounded-lg border transition-colors",
          dragging ? "border-accent-200 bg-surface text-accent-600" : "border-line bg-subtle text-ink-muted",
        )}
      >
        <UploadCloud className="size-5" strokeWidth={1.75} />
      </span>
      <p className="text-sm font-medium text-ink">
        {dragging ? "Drop to upload" : "Drag and drop files here"}
      </p>
      <p className="mt-1 text-[0.8125rem] text-ink-muted">
        {extensions.map((e) => e.slice(1).toUpperCase()).join(", ")} · up to {formatBytes(limits.maxUploadBytes)} each
      </p>
      <Button variant="secondary" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>
        Browse files
      </Button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={limits.acceptedExtensions.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose files to upload"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
