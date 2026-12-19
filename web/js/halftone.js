/* Signal halftone engine
   Re-prints a brand render (muted mp4 loop) as a field of dots, live, on a canvas.
   - one shared rAF loop that only runs while a field is on screen and the tab is visible
   - videos are created lazily, the first time their field comes near the viewport
   - prefers-reduced-motion: one still frame, no loop
   Usage: field(canvas, {src:'phi', cell:7, color:'#2433FF', bp:[['(max-width:820px)',{cell:5}]]}) */

export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(2, window.devicePixelRatio || 1);
const SMALL = matchMedia('(max-width:820px)');
const VW = 640, VH = 360; // render reference frame

const videos = new Map();
function video(name) {
  let v = videos.get(name);
  if (v) return v;
  v = document.createElement('video');
  Object.assign(v, { muted: true, defaultMuted: true, loop: true, playsInline: true, preload: 'auto' });
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1';
  v.src = `vid/${name}.mp4`;
  document.body.appendChild(v);
  if (RM) v.addEventListener('loadedmetadata', () => { v.currentTime = 1.2; }, { once: true });
  videos.set(name, v);
  return v;
}
const play = v => { if (!RM && !document.hidden) v.play().catch(() => {}); };

const fields = [];
let raf = 0;

class Field {
  constructor(cv, base) {
    this.cv = cv; this.base = base; this.ctx = cv.getContext('2d');
    this.vis = false; this.t0 = performance.now(); this.last = 0; this.lastT = -1;
    this.w = 0; this.h = 0;
  }
  get o() { // options with breakpoint overrides
    const o = { ...this.base };
    for (const [mq, ov] of this.base.bp || []) if (matchMedia(mq).matches) Object.assign(o, ov);
    return o;
  }
  build(force) {
    const r = this.cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (!force && Math.abs(r.width - this.w) < 1 && Math.abs(r.height - this.h) < 1) return;
    const o = this.opts = this.o;
    this.w = r.width; this.h = r.height;
    this.cv.width = Math.round(this.w * DPR); this.cv.height = Math.round(this.h * DPR);
    const c = o.cell;
    this.cols = Math.ceil(this.w / c); this.rows = Math.ceil(this.h / c);
    this.sm = document.createElement('canvas'); this.sm.width = this.cols; this.sm.height = this.rows;
    this.sc = this.sm.getContext('2d', { willReadFrequently: true });
    this.sc.imageSmoothingQuality = 'high';
    const n = this.cols * this.rows;
    this.lum = new Float32Array(n); this.rnd = new Float32Array(n);
    for (let i = 0; i < n; i++) this.rnd[i] = Math.random();
    this.lastT = -1;
    o.onBuild?.(this);
    if (this.v) { this.sample(true); this.draw(performance.now()); }
  }
  /* where the 640×360 render sits inside the canvas, in css px */
  box() {
    const o = this.opts, c = o.cell;
    const s = Math.min(this.cols / VW, this.rows / VH) * (o.zoom || 1) * c;
    const dw = VW * s * (o.sx || 1), dh = VH * s * (o.sy || 1);
    return { x0: (this.cols * c - dw) / 2 + (o.ox || 0) * this.cols * c, y0: (this.rows * c - dh) / 2 + (o.oy || 0) * this.rows * c, kx: dw / VW, ky: dh / VH };
  }
  sample(force) {
    const v = this.v;
    if (!v || v.readyState < 2 || !this.sc) return;
    if (!force && v.currentTime === this.lastT && !this.base.pan) return;
    this.lastT = v.currentTime;
    const { sc, cols, rows } = this, o = this.opts;
    sc.fillStyle = '#000'; sc.fillRect(0, 0, cols, rows);
    const s = Math.min(cols / v.videoWidth, rows / v.videoHeight) * (o.zoom || 1);
    const dw = v.videoWidth * s * (o.sx || 1), dh = v.videoHeight * s * (o.sy || 1);
    const ox = this.base.pan ? this.base.pan.x : (o.ox || 0), oy = this.base.pan ? this.base.pan.y : (o.oy || 0);
    sc.drawImage(v, (cols - dw) / 2 + ox * cols, (rows - dh) / 2 + oy * rows, dw, dh);
    const d = sc.getImageData(0, 0, cols, rows).data, lo = o.lo ?? .06, hi = o.hi ?? .85, g = o.gamma ?? 1.1, L = this.lum;
    for (let i = 0; i < L.length; i++) { let x = (d[i * 4] / 255 - lo) / (hi - lo); x = x < 0 ? 0 : x > 1 ? 1 : x; L[i] = x ** g; }
  }
  draw(now) {
    if (!this.lum) return;
    const ctx = this.ctx, o = this.opts, c = o.cell, cols = this.cols, rows = this.rows, rnd = this.rnd, L = this.lum;
    const t = (now - this.t0) / 1000, dt = Math.min(.1, this.pn ? (now - this.pn) / 1000 : 1); this.pn = now;
    if (!this.S || this.S.length !== L.length) this.S = new Float32Array(L.length);
    const S = this.S, k = RM ? 1 : 1 - Math.exp(-dt / (o.tau ?? .18)); // per-dot easing: every change glides
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, this.w, this.h);
    const intro = RM ? 1 : Math.min(1, t / (o.introT || 2.4)), R = c * .5 * (o.maxR || 1);
    ctx.fillStyle = o.color;
    if (o.grid) { // construction grid
      ctx.globalAlpha = .14; ctx.beginPath();
      for (let y = 0; y < rows; y += 2) for (let x = 0; x < cols; x += 2) { const cx = x * c + c / 2, cy = y * c + c / 2; ctx.moveTo(cx + .55, cy); ctx.arc(cx, cy, .55, 0, 6.2832); }
      ctx.fill(); ctx.globalAlpha = 1;
    }
    const B = this.base, gain = B.gain ?? 1, split = B.split ?? 9, p1 = new Path2D(), p2 = new Path2D();
    /* pointer: a soft, sprung push (dots part around the cursor), never a light */
    const P0 = B.ptr; let pr = 0, px = 0, py = 0, pk = 0;
    if (P0 && !RM) {
      const sk = 1 - Math.exp(-dt / .22);
      this.px = this.px == null ? P0.x : this.px + (P0.x - this.px) * sk;
      this.py = this.py == null ? P0.y : this.py + (P0.y - this.py) * sk;
      this.pa = (this.pa || 0) + ((P0.on ? 1 : 0) - (this.pa || 0)) * (1 - Math.exp(-dt / .45));
      pr = P0.r || 150; px = this.px; py = this.py; pk = this.pa;
    }
    const push = (P0 && P0.push) ?? c * 1.5, pg = (P0 && P0.k) ?? .18, pr2 = pr * pr;
    /* wave: a ring that travels out from a point when something happens */
    const W = B.wave; let wr = -1, wa = 0, wx = 0, wy = 0, ww = c * 5;
    if (W && !RM) { const age = (now - W.t) / 1000; if (age < (W.life || 1.8)) { wr = age * (W.speed || 360); wa = (W.amp || .32) * (1 - age / (W.life || 1.8)) ** 2; wx = W.x; wy = W.y; } }
    const fl = RM ? 0 : (o.flow ?? .12) * c, ft = t;
    for (let y = 0; y < rows; y++) {
      const cy0 = y * c + c / 2;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x, rr = rnd[i]; let v = L[i] * gain;
        if (o.floor) v = Math.max(v, o.floor * (.55 + .45 * rr));
        let cx = x * c + c / 2, cy = cy0;
        if (wr >= 0) { const d = Math.hypot(cx - wx, cy - wy) - wr; v += wa * Math.exp(-(d * d) / (ww * ww)) * (v > .02 ? 1 : .35); }
        if (!RM) {
          const li = Math.max(0, Math.min(1, intro * 1.6 - (x / cols) * .45 - rr * .15));
          v *= li * li * (3 - 2 * li);
        }
        S[i] += (v - S[i]) * k; v = S[i];
        if (v < .012) continue;
        if (fl) { const ph = rr * 6.2832; cx += fl * Math.sin(ft * .6 + y * .19 + ph); cy += fl * Math.cos(ft * .47 + x * .15 + ph); }
        if (pk > .002) { const dx = cx - px, dy = cy - py, d2 = dx * dx + dy * dy; if (d2 < pr2 * 4) { const f = Math.exp(-d2 / pr2) * pk, d = Math.sqrt(d2) || 1; cx += dx / d * push * f; cy += dy / d * push * f; v += pg * f * (v > .05 ? 1 : 0); } }
        const Pa = v > split ? p2 : p1; if (v > 1) v = 1;
        if (o.sq) { const r = Math.max(.4, R * .92 * v ** .7); Pa.rect(cx - r, cy - r, r * 2, r * 2); }
        else { const r = Math.max(.42, R * v ** .62); Pa.moveTo(cx + r, cy); Pa.arc(cx, cy, r, 0, 6.2832); }
      }
    }
    ctx.fill(p1);
    if (o.color2) { ctx.fillStyle = o.color2; ctx.fill(p2); } else ctx.fill(p2);
    if (o.mask) { ctx.globalCompositeOperation = 'destination-in'; o.mask(ctx, this.w, this.h); ctx.globalCompositeOperation = 'source-over'; }
    o.onDraw?.(this, t);
  }
  wake() {
    if (!this.v) {
      this.v = video(this.base.src);
      const first = () => { this.sample(true); this.draw(performance.now()); };
      if (this.v.readyState >= 2) first(); else this.v.addEventListener('loadeddata', first, { once: true });
      if (RM) this.v.addEventListener('seeked', first, { once: true });
    }
    play(this.v);
  }
}

function loop(now) {
  raf = 0;
  if (document.hidden) return;
  const minDt = SMALL.matches ? 30 : 0; // ~30fps on phones, ~60 elsewhere
  let any = false;
  for (const f of fields) {
    if (!f.vis) continue;
    any = true;
    if (now - f.last < minDt) continue;
    f.last = now; f.sample(); f.draw(now);
  }
  if (any) raf = requestAnimationFrame(loop);
}
const kick = () => { if (!raf && !RM) raf = requestAnimationFrame(loop); };

const io = new IntersectionObserver(entries => {
  for (const e of entries) {
    const f = fields.find(x => x.cv === e.target);
    if (!f) continue;
    f.vis = e.isIntersecting;
    if (f.vis) { if (!f.started) { f.started = true; f.t0 = performance.now(); } f.build(); f.wake(); kick(); }
    else if (f.v && !fields.some(x => x.vis && x.v === f.v)) f.v.pause();
  }
}, { rootMargin: '200px 0px' });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) videos.forEach(v => v.pause());
  else { fields.forEach(f => f.vis && f.v && play(f.v)); kick(); }
});

let rt;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => fields.forEach(f => f.build()), 160); });

export function field(cv, opts) {
  if (!cv) return null;
  const f = new Field(cv, opts);
  fields.push(f);
  io.observe(cv);
  return f;
}
export const rebuildAll = () => fields.forEach(f => f.build(true));
