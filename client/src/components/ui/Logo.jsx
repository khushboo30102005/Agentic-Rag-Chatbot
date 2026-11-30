/** Product mark: a document path resolving into a retrieved point. */
export function LogoMark({ className = "size-8" }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="url(#logo-bg)" />
      <path
        d="M10 9h8.5a4.5 4.5 0 0 1 0 9H14l6 5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="23" r="1.8" fill="#fff" fillOpacity="0.75" />
      <defs>
        <linearGradient id="logo-bg" x1="0" y1="0" x2="32" y2="32">
          <stop stopColor="#5B52EA" />
          <stop offset="1" stopColor="#7650E6" />
        </linearGradient>
      </defs>
    </svg>
  );
}
