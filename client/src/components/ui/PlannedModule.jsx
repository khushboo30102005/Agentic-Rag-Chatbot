import { PageHeader } from "./PageHeader";

/**
 * Honest placeholder for a module that is planned but not built yet.
 * Lists the scope so the page explains what is coming without showing fake data.
 */
export function PlannedModule({ title, description, phase, icon: Icon, sections }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
      <PageHeader title={title} description={description} />
      <div className="rounded-lg border border-line bg-surface shadow-card">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="flex size-8 items-center justify-center rounded-md bg-accent-50 text-accent-600">
            <Icon className="size-4" strokeWidth={1.75} />
          </span>
          <div className="flex-1">
            <p className="text-sm font-medium text-ink">Not available yet</p>
            <p className="text-xs text-ink-muted">This module is scheduled for {phase}.</p>
          </div>
        </div>
        <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
          {sections.map((s) => (
            <li key={s.title} className="px-5 py-4 sm:border-b sm:border-line sm:odd:border-r">
              <p className="text-[0.8125rem] font-medium text-ink">{s.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{s.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
