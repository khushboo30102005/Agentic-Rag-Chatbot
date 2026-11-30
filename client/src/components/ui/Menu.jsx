import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";

/**
 * Accessible action menu. Rendered in a portal with fixed positioning so it isn't clipped by
 * scrolling tables. Keyboard: Arrow keys / Home / End to move, Escape to close.
 *
 * items: [{ label, icon, onSelect, danger?, disabled?, hint? } | "separator"]
 */
export function Menu({ trigger, items, label }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = buttonRef.current.getBoundingClientRect();
      const menuH = menuRef.current?.offsetHeight ?? 240;
      const below = r.bottom + 4 + menuH < window.innerHeight;
      setPos({
        top: below ? r.bottom + 4 : r.top - 4 - menuH,
        right: Math.max(8, window.innerWidth - r.right),
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector('[role="menuitem"]:not([disabled])')?.focus();
    const onPointer = (e) => {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) close(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, close]);

  const onKeyDown = (e) => {
    const nodes = [...menuRef.current.querySelectorAll('[role="menuitem"]:not([disabled])')];
    const i = nodes.indexOf(document.activeElement);
    const go = (n) => {
      e.preventDefault();
      nodes[(n + nodes.length) % nodes.length]?.focus();
    };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(nodes.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      close();
    }
  };

  return (
    <>
      {trigger({
        ref: buttonRef,
        onClick: () => setOpen((o) => !o),
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-label": label,
      })}
      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={label}
            onKeyDown={onKeyDown}
            style={pos ? { top: pos.top, right: pos.right } : { visibility: "hidden" }}
            className="fixed z-[70] min-w-48 rounded-lg border border-line bg-surface p-1 shadow-float"
          >
            {items.map((item, idx) =>
              item === "separator" ? (
                <div key={`sep-${idx}`} role="separator" className="my-1 h-px bg-line" />
              ) : (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  title={item.disabled ? item.hint : undefined}
                  onClick={() => {
                    close();
                    item.onSelect();
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[0.8125rem] outline-none transition-colors",
                    "disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:bg-transparent",
                    item.danger
                      ? "text-danger-600 hover:bg-danger-50 focus:bg-danger-50"
                      : "text-ink hover:bg-subtle focus:bg-subtle",
                  )}
                >
                  {item.icon && <item.icon className="size-4 opacity-70" strokeWidth={1.75} />}
                  {item.label}
                </button>
              ),
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
