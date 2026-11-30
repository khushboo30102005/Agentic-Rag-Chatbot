export function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line-strong bg-surface px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 flex size-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink-muted">
          <Icon className="size-5" strokeWidth={1.75} />
        </div>
      )}
      <h2 className="text-[0.9375rem] font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{description}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
