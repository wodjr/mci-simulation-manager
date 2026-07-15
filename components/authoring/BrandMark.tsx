interface BrandMarkProps {
  className?: string;
}

// A simple pulse/ECG line rather than a literal medical cross, to avoid any resemblance to the
// Red Cross/Red Crescent protected emblem.
export function BrandMark({ className = 'h-12 w-12' }: BrandMarkProps) {
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-700 shadow-lg ${className}`}>
      <svg viewBox="0 0 48 48" fill="none" className="h-3/5 w-3/5" aria-hidden="true">
        <path
          d="M4 24H14L18 11L27 37L31 24H44"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
