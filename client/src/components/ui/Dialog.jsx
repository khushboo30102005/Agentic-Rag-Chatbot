import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { IconButton } from "./Button";
import { cn } from "../../lib/cn";

/**
 * Modal built on the native <dialog>: focus trapping, Escape-to-close, top-layer stacking and
 * inert background come from the browser.
 *
 * variant "center" = dialog, "drawer" = right-side panel.
 */
export function Dialog({ open, onClose, title, description, children, footer, variant = "center", className }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()} // backdrop click
      aria-labelledby="dialog-title"
      className={cn(
        "m-0 max-h-none max-w-none bg-transparent p-0 text-ink backdrop:bg-navy-950/40 backdrop:backdrop-blur-[1px]",
        variant === "center" && "fixed inset-0 m-auto h-fit w-[calc(100%-2rem)] max-w-md",
        variant === "drawer" && "fixed inset-y-0 right-0 left-auto h-dvh w-full max-w-xl",
      )}
    >
      {open && (
        <div
          className={cn(
            "flex flex-col bg-surface",
            variant === "center" && "rounded-lg border border-line shadow-float",
            variant === "drawer" && "h-full border-l border-line shadow-float",
            className,
          )}
        >
          <div className="flex items-start gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0 flex-1">
              <h2 id="dialog-title" className="truncate text-[0.9375rem] font-semibold text-ink">
                {title}
              </h2>
              {description && <p className="mt-0.5 text-[0.8125rem] text-ink-muted">{description}</p>}
            </div>
            <IconButton label="Close" onClick={onClose} className="-mr-1.5 -mt-0.5">
              <X className="size-4" />
            </IconButton>
          </div>
          <div className={cn(variant === "drawer" ? "scroll-quiet min-h-0 flex-1 overflow-y-auto" : "", "px-5 py-4")}>
            {children}
          </div>
          {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
