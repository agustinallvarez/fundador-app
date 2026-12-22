// Dot-style tab icons (Figma "icon/dots"): built from small circles to match the stipple identity.
type P = { size?: number; className?: string };
// rounded so server and browser render the same numbers (Math.cos/sin can differ in the last digit → hydration warning)
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const dot = (cx: number, cy: number, r = 1.4) => <circle key={`${r3(cx)}-${r3(cy)}`} cx={r3(cx)} cy={r3(cy)} r={r} />;

export function IconDiscover({ size = 22, className }: P) {
  const ring = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return dot(10 + Math.cos(a) * 6, 10 + Math.sin(a) * 6, 1.25);
  });
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>{ring}{dot(16.5, 16.5)}{dot(18.6, 18.6)}{dot(20.6, 20.6)}</svg>;
}
export function IconProjects({ size = 22, className }: P) {
  const sq = (x: number, y: number) => [dot(x, y), dot(x + 4, y), dot(x, y + 4), dot(x + 4, y + 4)];
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>{sq(3, 3)}{sq(14, 3)}{sq(3, 14)}{sq(14, 14)}</svg>;
}
export function IconFundi({ size = 22, className }: P) {
  const ring = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return dot(12 + Math.cos(a) * 9, 12.5 + Math.sin(a) * 3.4, 1.15);
  });
  const stem = Array.from({ length: 7 }, (_, i) => dot(12, 2.5 + i * 3.2, 1.15));
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>{ring}{stem}</svg>;
}
export function IconInbox({ size = 22, className }: P) {
  const pts: [number, number][] = [[4, 6], [8, 6], [12, 6], [16, 6], [20, 6], [4, 10], [20, 10], [4, 14], [8, 14], [16, 14], [20, 14], [12, 16.5], [4, 18], [20, 18], [8, 19], [12, 19], [16, 19]];
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>{pts.map(([x, y]) => dot(x, y, 1.25))}</svg>;
}
export function IconPlus({ size = 18, className }: P) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={className}><path d="M12 5v14M5 12h14" /></svg>;
}
export function IconBack({ size = 20, className }: P) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M15 5l-7 7 7 7" /></svg>;
}
export function IconClose({ size = 20, className }: P) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className}><path d="M6 6l12 12M18 6L6 18" /></svg>;
}
export function IconCheck({ size = 14, className }: P) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
}
export function IconSend({ size = 18, className }: P) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 19V5M6 11l6-6 6 6" /></svg>;
}
