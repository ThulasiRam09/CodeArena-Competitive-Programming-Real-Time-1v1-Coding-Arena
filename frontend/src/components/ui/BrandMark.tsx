export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center border border-edge-strong bg-jet"
      style={{ width: size, height: size, borderRadius: '4px' }}
    >
      <svg
        width={Math.round(size * 0.72)}
        height={Math.round(size * 0.72)}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="caGoldMark" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--accent-secondary)" />
            <stop offset="50%" stopColor="var(--accent-primary)" />
            <stop offset="100%" stopColor="var(--accent-highlight)" />
          </linearGradient>
        </defs>
        <path
          d="M9 8L3.5 14L9 20M19 8L24.5 14L19 20"
          stroke="var(--text-primary)"
          strokeWidth="2.4"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <line
          x1="16"
          y1="6"
          x2="12"
          y2="22"
          stroke="url(#caGoldMark)"
          strokeWidth="2.6"
          strokeLinecap="square"
        />
      </svg>
    </span>
  );
}
