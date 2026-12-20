/** Shown instantly while a screen loads: the shape of a list screen, shimmering. */
export default function Loading() {
  return (
    <div className="skeleton-delay px-5 pt-6 lg:px-10 lg:pt-10" aria-busy aria-label="loading">
      <div className="skeleton h-3 w-28" />
      <div className="skeleton mt-3 h-8 w-56 lg:h-10 lg:w-72" />
      <div className="mt-5 flex gap-1.5">
        {[64, 72, 92, 70].map((w, i) => <div key={i} className="skeleton h-6 rounded-pill" style={{ width: w }} />)}
      </div>
      <div className="mt-5 grid gap-3 lg:max-w-[760px] lg:gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-card border border-line bg-white p-4 lg:p-5" style={{ opacity: 1 - i * 0.25 }}>
            <div className="flex items-center gap-2"><div className="skeleton size-[22px] rounded-full" /><div className="skeleton h-3 w-32" /></div>
            <div className="skeleton mt-4 h-5 w-40" />
            <div className="skeleton mt-2.5 h-3 w-full max-w-[420px]" />
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5"><div className="skeleton h-5 w-36" /><div className="skeleton h-8 w-20 rounded-pill" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
