import { cn } from "../../lib/cn";

const variants = {
  primary:
    "bg-accent-600 text-white hover:bg-accent-700 disabled:bg-accent-200 disabled:text-white",
  secondary:
    "bg-surface text-ink border border-line hover:border-line-strong hover:bg-subtle disabled:text-ink-faint",
  ghost: "text-ink-muted hover:text-ink hover:bg-subtle disabled:text-ink-faint",
  danger: "bg-surface text-danger-600 border border-line hover:bg-danger-50",
};

const sizes = {
  sm: "h-8 px-3 text-[0.8125rem] gap-1.5",
  md: "h-9 px-3.5 text-sm gap-2",
};

export function Button({ variant = "secondary", size = "md", className, type = "button", ...props }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-md font-medium whitespace-nowrap",
        "transition-colors duration-150 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

/** Square icon-only button. `label` is required for screen readers. */
export function IconButton({ label, className, type = "button", tone = "light", ...props }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors duration-150",
        tone === "light"
          ? "text-ink-muted hover:bg-subtle hover:text-ink"
          : "text-navy-400 hover:bg-navy-800 hover:text-white",
        "disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}
