/** Small fundi glyph (mint ring + stem) used in fundi notes and chips. */
export function FundiMini({ size = 12, color = "#4be3a1" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      <ellipse cx="12" cy="12.5" rx="9.5" ry="3.6" fill="none" stroke={color} strokeWidth="2.2" />
      <line x1="12" y1="2" x2="12" y2="22" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
