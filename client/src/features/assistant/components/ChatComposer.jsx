import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { ArrowUp, FileText, Paperclip, Square, X } from "lucide-react";
import { IconButton } from "../../../components/ui/Button";
import { formatBytes } from "../../../lib/format";
import { ACCEPTED_EXTENSIONS } from "../../../config/files";
import { cn } from "../../../lib/cn";

const MAX_HEIGHT = 200;

/**
 * Message composer. Enter sends, Shift+Enter inserts a newline.
 * Attached files are passed to `onSubmit`; uploading them into the knowledge base is wired up in Phase 2.
 */
export const ChatComposer = forwardRef(function ChatComposer(
  { value, onChange, onSubmit, onStop, busy, attachments, onAttachmentsChange },
  ref,
) {
  const textareaRef = useRef(null);
  const fileRef = useRef(null);

  useImperativeHandle(ref, () => ({
    focus: () => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    },
  }));

  // Auto-grow up to MAX_HEIGHT.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const canSend = value.trim().length > 0 && !busy;

  const submit = () => {
    if (canSend) onSubmit();
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const onFiles = (e) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length) onAttachmentsChange([...attachments, ...files]);
    e.target.value = "";
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="rounded-lg border border-line bg-surface shadow-float transition-[border-color,box-shadow] duration-150 focus-within:border-accent-400 focus-within:ring-3 focus-within:ring-accent-100"
    >
      {attachments.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-3 pt-3" aria-label="Attached files">
          {attachments.map((file, i) => (
            <li
              key={`${file.name}-${i}`}
              className="flex max-w-60 items-center gap-2 rounded-md border border-line bg-subtle py-1 pl-2 pr-1 text-xs"
            >
              <FileText className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="truncate text-ink">{file.name}</span>
              <span className="shrink-0 text-ink-faint">{formatBytes(file.size)}</span>
              <button
                type="button"
                onClick={() => onAttachmentsChange(attachments.filter((_, j) => j !== i))}
                aria-label={`Remove ${file.name}`}
                className="rounded p-0.5 text-ink-faint hover:bg-line hover:text-ink"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
          <li className="w-full text-2xs text-ink-faint">
            These files will be added to your knowledge base and become searchable once indexed.
          </li>
        </ul>
      )}

      <label htmlFor="chat-input" className="sr-only">
        Ask a question about your documents
      </label>
      <textarea
        id="chat-input"
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Ask a question about your documents…"
        className="scroll-quiet block w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[0.9375rem] leading-6 text-ink outline-none placeholder:text-ink-faint"
        style={{ maxHeight: MAX_HEIGHT }}
      />

      <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-1">
        <div className="flex items-center gap-1">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS.join(",")}
            className="hidden"
            onChange={onFiles}
            tabIndex={-1}
          />
          <IconButton label="Attach files" onClick={() => fileRef.current?.click()}>
            <Paperclip className="size-4" strokeWidth={1.75} />
          </IconButton>
          <span className="hidden text-2xs text-ink-faint sm:inline">
            <kbd className="font-mono">Enter</kbd> to send · <kbd className="font-mono">Shift + Enter</kbd> for a new line
          </span>
        </div>

        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            className="flex size-8 items-center justify-center rounded-md bg-ink text-white transition-colors hover:bg-ink/85"
          >
            <Square className="size-3 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            className={cn(
              "flex size-8 items-center justify-center rounded-md transition-colors duration-150",
              canSend ? "bg-accent-600 text-white hover:bg-accent-700" : "bg-subtle text-ink-faint",
            )}
          >
            <ArrowUp className="size-4" strokeWidth={2} />
          </button>
        )}
      </div>
    </form>
  );
});
