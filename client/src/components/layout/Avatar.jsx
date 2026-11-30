import { cn } from "../../lib/cn";

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export function Avatar({ name, src, className }) {
  if (src) {
    return <img src={src} alt="" className={cn("size-8 rounded-full object-cover", className)} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-500 to-violet-600 text-[0.6875rem] font-semibold text-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
