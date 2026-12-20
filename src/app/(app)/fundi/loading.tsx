/** fundi loads on black, so the skeleton is black too. */
export default function Loading() {
  return (
    <div className="dark-surface skeleton-delay min-h-dvh px-5 pt-6 lg:px-10 lg:pt-10" aria-busy aria-label="loading">
      <div className="skeleton h-3 w-24" />
      <div className="skeleton mt-3 h-8 w-32" />
      <div className="mt-6 grid gap-3 lg:max-w-[760px]">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-28 rounded-card" style={{ opacity: 1 - i * 0.25 }} />)}
      </div>
    </div>
  );
}
