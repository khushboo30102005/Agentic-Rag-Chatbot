import { cn } from "../../lib/cn";

export function Spinner({ className }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        "inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent",
        className,
      )}
    />
  );
}

/** Three-dot typing indicator used while the assistant is generating. */
export function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" role="status" aria-label="Generating response">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 rounded-full bg-accent-500"
          style={{ animation: `pulse-dot 1.2s ${i * 0.15}s infinite ease-in-out` }}
        />
      ))}
    </span>
  );
}
