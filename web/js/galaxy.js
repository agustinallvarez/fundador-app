// Fine "galaxy" rings: tiny dots that orbit an ellipse, each at its own speed (inner ones faster),
// with a slow breathing drift, twinkling dust and an optional set of gaps they flow through.
const TAU = Math.PI * 2;
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function galaxy(cv, o) {
  const ctx = cv.getContext('2d');
  const color = o.color || '#2433FF';
  let w = 0, h = 0, dpr = 1, rings = [], pts = [];
  let sd = o.seed || 17; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const period = o.period || 70; // seconds per turn at k = 1
  function build() {
    const b = cv.getBoundingClientRect(); w = b.width; h = b.height;
    dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    rings = o.rings(w, h); sd = o.seed || 17; pts = [];
    rings.forEach((g, ri) => {
      const n = g.n || 1200, th = g.thick ?? 0.03, r0 = g.r ? g.r[0] : 0.35, r1 = g.r ? g.r[1] : 1.0;
      for (let i = 0; i < n; i++) {
        const dust = rnd() < (g.dust ?? 0.12);
        const k = dust ? 1 + gauss() * (g.spread ?? 0.35) : 1 + gauss() * th;
        const a = (g.a0 != null) ? g.a0 + rnd() * (g.a1 - g.a0) : rnd() * TAU;
        pts.push({ ri, a, k: Math.max(0.15, k), w: (TAU / period) * Math.pow(Math.max(0.35, k), -1.5) * (0.85 + rnd() * 0.3) * (g.dir || 1),
          r: dust ? r0 * (0.6 + rnd() * 0.6) : r0 + (r1 - r0) * rnd() * rnd(), ph: rnd() * TAU, dust });
      }
    });
  }
  build(); addEventListener('resize', build);
  let T = 0, boost = 0, lastY = scrollY, born = -1, vis = false, raf = 0, last = 0;
  if (o.scroll !== false) addEventListener('scroll', () => { const d = Math.abs(scrollY - lastY); lastY = scrollY; if (vis) boost = Math.min(6, boost + d * 0.02); }, { passive: true });
  const LV = 8, bins = Array.from({ length: LV }, () => []);
  const api = { gaps: [], gapW: 0.12, alpha: 1, draw: null };
  function draw(t, dt) {
    if (born < 0) born = t;
    boost *= Math.exp(-dt / 0.8); T += dt * (1 + boost);
    const fade = RM || o.intro === false ? 1 : Math.min(1, (t - born) / 1.6);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    for (const b of bins) b.length = 0;
    const gaps = api.gaps, gw = api.gapW;
    for (const p of pts) {
      const g = rings[p.ri];
      let a = p.a + p.w * T;
      if (g.a0 != null) { const span = g.a1 - g.a0; a = g.a0 + (((a - g.a0) % span) + span) % span; }
      const k = p.k * (1 + 0.012 * Math.sin(T * 0.25 + p.ph));
      const x = g.cx + Math.cos(a) * g.rx * k, y = g.cy + Math.sin(a) * g.ry * k;
      if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
      const sn = Math.sin(a + (g.tilt || 0));
      let al = (g.alpha ?? 0.8) * (0.55 + 0.45 * (sn + 1) / 2);
      let r = p.r * (0.8 + 0.3 * (sn + 1) / 2);
      if (p.dust) { al *= 0.6; r *= 0.6 + 0.4 * Math.sin(t * 1.4 + p.ph); if (r <= 0.05) continue; }
      if (gaps.length && !p.dust) {
        let m = 1;
        for (const ga of gaps) { let d = Math.abs(((a - ga) % TAU + TAU) % TAU); if (d > Math.PI) d = TAU - d; const s = Math.min(1, d / gw); m = Math.min(m, s * s * (3 - 2 * s)); }
        al *= m; if (al < 0.02) continue;
      }
      if (g.a0 != null && g.edge) { const span = g.a1 - g.a0, q = (a - g.a0) / span; al *= Math.min(1, q / g.edge, (1 - q) / g.edge); }
      al *= fade * api.alpha;
      const bi = Math.min(LV - 1, Math.floor(al * LV)); if (bi < 0) continue;
      bins[bi].push(x, y, r);
    }
    ctx.fillStyle = color;
    for (let bi = 0; bi < LV; bi++) {
      const a = bins[bi]; if (!a.length) continue;
      ctx.globalAlpha = (bi + 0.5) / LV; ctx.beginPath();
      for (let j = 0; j < a.length; j += 3) { ctx.moveTo(a[j] + a[j + 2], a[j + 1]); ctx.arc(a[j], a[j + 1], a[j + 2], 0, TAU); }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (api.draw) api.draw(ctx, T, t, fade);
  }
  const frame = now => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
    draw(now / 1000, dt);
    if (vis && !RM) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(es => es.forEach(e => {
    vis = e.isIntersecting; cancelAnimationFrame(raf); last = 0;
    if (vis) raf = requestAnimationFrame(frame);
  }), { threshold: 0 }).observe(cv);
  if (RM) setTimeout(() => draw(9, 0), 120);
  api.geo = () => rings;
  api.rebuild = build;
  return api;
}
