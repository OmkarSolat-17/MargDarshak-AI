/**
 * The MargDarshak mark.
 *
 * A dashed path climbing from a hollow origin — where the student stands
 * today — to a solid, haloed destination. The same drawing is used for the
 * favicon (src/app/icon.svg), so the tab and the header match.
 *
 * Hand-authored SVG rather than a raster: it stays crisp at the 16px favicon
 * size and inherits the product's gradient instead of approximating it.
 */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  const uid = `md-${size}`;
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="MargDarshak AI"
    >
      <defs>
        <linearGradient id={`${uid}-path`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1b2032" />
          <stop offset="100%" stopColor="#0c0f1a" />
        </linearGradient>
        <linearGradient id={`${uid}-edge`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      <rect width="32" height="32" rx="8" fill={`url(#${uid}-bg)`} />
      <rect x="1" y="1" width="30" height="30" rx="7" fill="none" stroke={`url(#${uid}-edge)`} strokeWidth="1.5" />

      <path
        d="M7.5 24.5 C 12 24.5, 13.5 16.5, 18 13 S 23.5 8.5, 24.5 7.5"
        fill="none"
        stroke={`url(#${uid}-path)`}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="0.1 4.6"
      />

      <circle cx="7.5" cy="24.5" r="2.6" fill="none" stroke="#818cf8" strokeWidth="1.6" />
      <circle cx="24" cy="8" r="6.2" fill="#22d3ee" opacity="0.14" />
      <circle cx="24" cy="8" r="3.5" fill="#22d3ee" />
      <circle cx="24" cy="8" r="1.4" fill="#05060b" />
    </svg>
  );
}
