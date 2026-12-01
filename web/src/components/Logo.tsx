/** Flaches Scheiben-Zeichen in einer Farbe + Schriftzug */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10.25" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2.25" fill="currentColor" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-[17px] font-medium">
      <span className="text-accent"><LogoMark /></span>
      DartsWM <span className="text-muted">2027</span>
    </span>
  );
}
