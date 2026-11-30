import { ArrowUpRight } from "lucide-react";

export function QuickActionCard({ icon: Icon, title, description, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex h-full flex-col rounded-lg border border-line bg-surface p-4 text-left shadow-card transition-[border-color,box-shadow] duration-150 hover:border-accent-200 hover:shadow-float"
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="flex size-8 items-center justify-center rounded-md bg-accent-50 text-accent-600 transition-colors duration-150 group-hover:bg-accent-600 group-hover:text-white">
          <Icon className="size-4" strokeWidth={1.75} />
        </span>
        <ArrowUpRight
          className="size-4 text-ink-faint opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </div>
      <span className="text-sm font-semibold text-ink">{title}</span>
      <span className="mt-1 text-[0.8125rem] leading-snug text-ink-muted">{description}</span>
    </button>
  );
}
