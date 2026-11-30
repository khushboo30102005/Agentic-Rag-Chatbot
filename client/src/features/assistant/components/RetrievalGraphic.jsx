/**
 * Decorative illustration of retrieval: stacked document pages with highlighted passages
 * converging on a single answer. Pure SVG, so it stays crisp and has no asset dependency.
 */
export function RetrievalGraphic({ className }) {
  return (
    <svg viewBox="0 0 260 160" className={className} aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="rg-link" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#6A60EF" stopOpacity="0.15" />
          <stop offset="1" stopColor="#6D4AE6" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="rg-node" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#5B52EA" />
          <stop offset="1" stopColor="#7650E6" />
        </linearGradient>
      </defs>

      {/* Page stack */}
      <g>
        <rect x="22" y="30" width="78" height="100" rx="6" fill="#F1F2F5" stroke="#E4E6EC" />
        <rect x="32" y="22" width="78" height="100" rx="6" fill="#F7F7F9" stroke="#E4E6EC" />
        <rect x="42" y="14" width="78" height="100" rx="6" fill="#fff" stroke="#D3D6DF" />
        {/* text lines */}
        {[30, 40, 50, 60, 70, 80, 90, 100].map((y, i) => (
          <rect
            key={y}
            x="52"
            y={y}
            width={i % 3 === 2 ? 38 : 58}
            height="3"
            rx="1.5"
            fill={i === 2 || i === 5 ? "#C9C6F9" : "#E4E6EC"}
          />
        ))}
        {/* highlighted passages */}
        <rect x="49" y="46.5" width="64" height="10" rx="2" fill="#6A60EF" fillOpacity="0.08" stroke="#8B83F7" strokeOpacity="0.5" />
        <rect x="49" y="76.5" width="64" height="10" rx="2" fill="#6A60EF" fillOpacity="0.08" stroke="#8B83F7" strokeOpacity="0.5" />
      </g>

      {/* Retrieval links */}
      <path d="M113 51.5 C 150 51.5, 150 72, 178 72" stroke="url(#rg-link)" strokeWidth="1.5" />
      <path d="M113 81.5 C 150 81.5, 150 80, 178 80" stroke="url(#rg-link)" strokeWidth="1.5" />
      <circle cx="113" cy="51.5" r="2" fill="#8B83F7" />
      <circle cx="113" cy="81.5" r="2" fill="#8B83F7" />

      {/* Answer node */}
      <rect x="178" y="56" width="62" height="40" rx="7" fill="url(#rg-node)" />
      <rect x="188" y="67" width="36" height="3" rx="1.5" fill="#fff" fillOpacity="0.9" />
      <rect x="188" y="74.5" width="42" height="3" rx="1.5" fill="#fff" fillOpacity="0.6" />
      <rect x="188" y="82" width="24" height="3" rx="1.5" fill="#fff" fillOpacity="0.6" />
      <circle cx="232" cy="64" r="1.5" fill="#fff" fillOpacity="0.8" />
    </svg>
  );
}
