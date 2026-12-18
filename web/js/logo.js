/* fundador · hero lockup printed in halftone signal squares (v19, option B).
   The full logo (Φ + FUNDADOR wordmark) is rasterised to a cell grid. Solid cells print as cobalt squares,
   the soft edge around the letters prints as mono characters (the ascii fringe). A slow light sweeps across,
   the pointer decodes the field around it, and on load every cell decodes from a random glyph into place. */
import { RM } from './halftone.js';

const DPR = Math.min(2, window.devicePixelRatio || 1);
const RAMP = ' .·:-=+*#';
const NOISE = '01#*+=-:·<>/\\';
const PHI = { // logo Φ, viewBox 28×28 (master component 3572:2065)
  ring: 'M24.08 14c0 4.18-4.51 7.56-10.08 7.56S3.92 18.18 3.92 14 8.43 6.44 14 6.44 24.08 9.82 24.08 14z',
  bar: 'M14 3.36V24.64'
};

export function lockup(cv, { color = '#2433FF', color2 = null, still = null, cell = 7, bp = [], wave = 0 } = {}) {
  if (!cv) return null;
  const ctx = cv.getContext('2d');
  const st = { w: 0, h: 0, cols: 0, rows: 0, cov: null, halo: null, rnd: null, born: null, t0: 0, ptr: { x: -1e4, y: -1e4, on: 0, a: 0 }, vis: true };
  const opt = () => { let o = { cell, stack: false }; for (const [mq, ov] of bp) if (matchMedia(mq).matches) o = { ...o, ...ov }; return o; };

  /* draw the lockup into a hi-res canvas; returns its own aspect so the canvas can size itself */
  function paint(g, W, H, stack, blur) {
    g.clearRect(0, 0, W, H); g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    if (blur) g.filter = `blur(${blur}px)`;
    const L = layout(stack);
    const k = Math.min(W / L.w, H / L.h) * .94, ox = (W - L.w * k) / 2, oy = (H - L.h * k) / 2;
    g.save(); g.translate(ox, oy); g.scale(k, k);
    // Φ mark
    g.save(); g.translate(L.mx, L.my); g.scale(L.ms / 28, L.ms / 28);
    g.lineWidth = 2.5; g.stroke(new Path2D(PHI.ring)); g.stroke(new Path2D(PHI.bar));
    g.beginPath(); g.arc(14, 2.52, 2.1, 0, 6.2832); g.fill();
    g.beginPath(); g.arc(14, 25.48, 1.5, 0, 6.2832); g.lineWidth = 1.2; g.stroke();
    g.restore();
    // wordmark, tracked 20%
    g.font = `500 ${L.fs}px "Geist Mono", "JetBrains Mono", monospace`; g.textBaseline = 'alphabetic';
    let x = L.tx; for (const ch of 'FUNDADOR') { g.fillText(ch, x, L.ty); x += g.measureText(ch).width + L.fs * .2; }
    g.restore(); g.filter = 'none';
  }
  function layout(stack) { // in abstract units: mark height 100
    const m = document.createElement('canvas').getContext('2d'), ms = 100, cap = ms * .5, fs = cap / .7;
    m.font = `500 ${fs}px "Geist Mono", "JetBrains Mono", monospace`;
    let tw = 0; for (const ch of 'FUNDADOR') tw += m.measureText(ch).width + fs * .2; tw -= fs * .2;
    if (stack) { const w = Math.max(tw, ms), h = ms + ms * .3 + cap; return { w, h, ms, mx: (w - ms) / 2, my: 0, fs, tx: (w - tw) / 2, ty: ms * 1.3 + cap }; }
    const gap = ms * .36, w = ms + gap + tw;
    return { w, h: ms, ms, mx: 0, my: 0, fs, tx: ms + gap, ty: ms / 2 + cap / 2 };
  }

  function build() {
    const r = cv.parentElement.getBoundingClientRect(); if (!r.width) return;
    const o = opt(), L = layout(o.stack), pad = o.stack ? .16 : .06;
    const w = r.width, h = Math.round(w * (L.h / L.w) * (1 + pad * 2) + (o.stack ? 0 : o.cell * 4));
    if (Math.abs(w - st.w) < 1 && Math.abs(h - st.h) < 1 && o.cell === st.cell) return;
    Object.assign(st, { w, h, cell: o.cell, stack: o.stack });
    cv.style.height = h + 'px'; cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    const c = o.cell, cols = Math.floor(w / c), rows = Math.floor(h / c), S = 6;
    st.cols = cols; st.rows = rows; st.ox = (w - cols * c) / 2; st.oy = (h - rows * c) / 2;
    const big = document.createElement('canvas'); big.width = cols * S; big.height = rows * S;
    const small = document.createElement('canvas'); small.width = cols; small.height = rows;
    const sg = small.getContext('2d', { willReadFrequently: true }), bg = big.getContext('2d');
    const read = blur => {
      paint(bg, big.width, big.height, o.stack, blur);
      sg.clearRect(0, 0, cols, rows); sg.imageSmoothingQuality = 'high'; sg.drawImage(big, 0, 0, cols, rows);
      const d = sg.getImageData(0, 0, cols, rows).data, a = new Float32Array(cols * rows);
      for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
      return a;
    };
    st.cov = read(0); st.halo = read(c * S * 2.2);
    let mx = 0; for (const v of st.halo) mx = Math.max(mx, v); for (let i = 0; i < st.halo.length; i++) st.halo[i] = (st.halo[i] / (mx || 1)) ** 2;
    const n = cols * rows; st.rnd = new Float32Array(n); st.ch = new Uint8Array(n);
    for (let i = 0; i < n; i++) { st.rnd[i] = Math.random(); st.ch[i] = Math.random() * NOISE.length | 0; }
    if (!st.t0) st.t0 = performance.now();
  }

  function draw(now) {
    if (!st.cov) return;
    const t = (now - st.t0) / 1000, c = st.cell, { cols, rows, cov, halo, rnd, ox, oy } = st;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, st.w, st.h);
    // halftone signal: squares are biggest and white at the Φ and shrink along the wordmark.
    // a light band crosses every 8 s and the pointer carries its own light.
    const per = 8, ph = (t % per) / per, sx = (-.2 + ph * 1.6) * cols, sw = cols * .07;
    const P = st.ptr; P.a += ((P.on ? 1 : 0) - P.a) * .12;
    if (P.sx == null) { P.sx = P.x; P.sy = P.y; } P.sx += (P.x - P.sx) * .18; P.sy += (P.y - P.sy) * .18;
    const pr = c * 16, pr2 = pr * pr, phiEnd = st.phiEnd || .17;
    const sq = new Path2D(), sq2 = new Path2D(), D = cv.dataset.dump ? { sq: [], w: st.w, h: st.h, c } : null;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, v = cov[i], hl = halo[i];
      if (v < .05 && hl < .02) continue;
      const cx = ox + x * c + c / 2, cy = oy + y * c + c / 2, u = st.stack ? (y / rows) * .3 : x / cols;
      const born = RM ? 1 : Math.max(0, Math.min(1, (t - .1 - rnd[i] * .5 - u * .9) / .5));
      if (born <= 0) continue;
      const sb = RM ? 0 : Math.exp(-(((x - sx) / sw) ** 2));
      let pf = 0;
      if (!RM && P.a > .01) { const dx = cx - P.sx, dy = cy - P.sy, d2 = dx * dx + dy * dy; if (d2 < pr2 * 3) pf = Math.exp(-d2 / pr2) * P.a; }
      const lt = Math.min(1, .55 + .45 * Math.exp(-(((u - .08) / .35) ** 2)) + sb * .3 + pf * .4);
      const core = v > .5;
      const wv = (RM || !wave) ? 1 : 1 + wave * Math.sin(x * .21 + y * .13 - t * 2.3);
      let s = Math.max(core ? v : 0, hl * .55 * (1 + pf)) * lt * born * c * .5 * wv;
      if (s > c * .47) s = c * .47;
      if (s < .35) continue;
      const hot = core && ((st.stack ? y / rows < .62 : u < phiEnd) || sb > .5 || pf > .35);
      (hot && color2 ? sq2 : sq).rect(cx - s, cy - s, s * 2, s * 2);
      if (D) D.sq.push([+(cx - s).toFixed(1), +(cy - s).toFixed(1), +(s * 2).toFixed(1), hot ? 1 : 0]);
    }
    ctx.fillStyle = color; ctx.fill(sq); if (color2) { ctx.fillStyle = color2; ctx.fill(sq2); }
    if (D) cv.__dump = D;
  }

  const host = cv.parentElement;
  if (!RM && matchMedia('(hover:hover)').matches) {
    host.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); st.ptr.x = e.clientX - r.left; st.ptr.y = e.clientY - r.top; st.ptr.on = 1; });
    host.addEventListener('pointerleave', () => { st.ptr.on = 0; });
  }
  new IntersectionObserver(([e]) => { st.vis = e.isIntersecting; }).observe(cv);
  const go = () => { build(); draw(performance.now()); };
  (document.fonts?.load ? Promise.all([document.fonts.load('500 40px "Geist Mono"'), document.fonts.load('500 20px "JetBrains Mono"')]).catch(() => {}) : Promise.resolve()).then(() => {
    go(); addEventListener('resize', () => { st.w = 0; go(); });
    if (!RM) { const f = now => { if (st.vis && !document.hidden) draw(now); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  });
  return st;
}
