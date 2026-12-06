import { SectorThemeId } from '../lib/sectorTheme';

export function MenuDivider({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-4 my-8" aria-hidden="true">
      <div className="h-px flex-1 bg-[var(--s-border)]" />
      {label ? (
        <span className="font-display italic text-xs text-[var(--s-ink-subtle)] tracking-wide whitespace-nowrap">
          {label}
        </span>
      ) : (
        <svg
          width="28"
          height="12"
          viewBox="0 0 28 12"
          fill="none"
          className="text-[var(--s-ink-subtle)] shrink-0"
        >
          <path
            d="M1 6H9M19 6H27M14 2C11.8 2 10.5 4.2 10.5 6C10.5 7.8 11.8 10 14 10C16.2 10 17.5 7.8 17.5 6C17.5 4.2 16.2 2 14 2Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="14" cy="6" r="1.4" fill="currentColor" />
        </svg>
      )}
      <div className="h-px flex-1 bg-[var(--s-border)]" />
    </div>
  );
}

export function SectorMark({
  sector,
  className = 'w-6 h-6',
}: {
  sector: SectorThemeId;
  className?: string;
}) {
  if (sector === 'gastronomia') {
    // Bistro cloche emblem
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <circle cx="16" cy="7.5" r="2" stroke="currentColor" strokeWidth="1.7" />
        <path
          d="M5.5 22C5.5 15.6487 10.201 10.5 16 10.5C21.799 10.5 26.5 15.6487 26.5 22"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M10.5 16.5C11.7 14.7 13.5 13.7 15.5 13.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path d="M3 22.5H29" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M7.5 25.5H24.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (sector === 'supermercado') {
    // Structured market basket emblem
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <path
          d="M10 13L13.5 6.5M22 13L18.5 6.5"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M4.5 13H27.5L25 24.5C24.75 25.65 23.75 26.5 22.55 26.5H9.45C8.25 26.5 7.25 25.65 7 24.5L4.5 13Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 17V22.5M16 17V22.5M20.5 17V22.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Belleza: minimalist perfume / botanical cosmetic bottle emblem
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="12.5" y="4.5" width="7" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" />
      <path d="M13.5 8.5V11.5M18.5 8.5V11.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="7" y="11.5" width="18" height="15.5" rx="4.5" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M11.5 17.5C13 16 19 16 20.5 17.5C19 19 17.5 21 16 22.5C14.5 21 13 19 11.5 17.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
