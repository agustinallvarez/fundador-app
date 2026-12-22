// v22 · v20 improved: stippled hero, galaxy statement, fundi with the mint orb, idea flow, cierre 01 footer
import { Stipple, field } from './stipple.js';
import { galaxy } from './galaxy.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const COB = '#2433FF', MINT = '#4BE3A1';
const TAU = Math.PI * 2;

// runs fn(t, dt) every frame while el is on screen
function loopWhileVisible(el, fn, threshold = 0.02) {
  let vis = false, raf = 0, last = 0, T = 0;
  const frame = now => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; T += dt;
    fn(T, dt);
    if (vis && !RM) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(es => es.forEach(e => {
    vis = e.isIntersecting; cancelAnimationFrame(raf); last = 0;
    if (vis) raf = requestAnimationFrame(frame);
  }), { threshold }).observe(el);
}
function fitCanvas(cv) {
  const b = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.height * dpr);
  return { w: b.width, h: b.height, dpr };
}

/* ---------- 01 · hero: the fine stippled Φ (v21.1), right side, cursor and light band ---------- */
const HERO = { W: 1440, H: 900, cx: 978, cy: 416, rx: 418, ry: 178, sw: 50, top: 92, bot: 852, gap: 8, cell: 2.5, r0: 0.4, r1: 0.6, fl: 0.4, lt: 1.9, back: 0.82, halo: 0.22, hd: 12, rd: 0.45, orbits: [[1.24, 1500, 0.5], [1.55, 1800, 0.36], [1.95, 2100, 0.24], [2.4, 2400, 0.14]], dust: 4200, seed: 11 };
Stipple($('#heroCv'), { params: HERO, colors: [COB, COB, COB, COB], alphas: [0.8, 1, 0.6, 0.5], fit: 'right', ax: 0.66, galaxy: true, period: 80, intro: 'spiral', drift: 0.35, bandPeriod: 14, bandW: 0.25, bandK: 0.35 });

/* ---------- 02 · statement: words ink in with the scroll; the dotted ring turns like a galaxy ---------- */
{
  const sec = $('#what'), cv = $('#stmtCv'), ctx = cv.getContext('2d');
  const st = $('#stmtText');
  st.innerHTML = st.textContent.split(' ').map(w => `<span class="wd">${w}</span>`).join(' ');
  const words = $$('.wd', st);
  const G = { W: 1440, H: 760, cx: 820, cy: 700, rx: 760, ry: 140, sw: 28, nostem: true, gap: 0, cell: 3, r0: 0.55, r1: 0.75, fl: 0.3, lt: 1.9, back: 0.75, halo: 0.2, hd: 12, rd: 0.6, orbits: [[1.16, 1300, 0.45], [1.38, 1500, 0.28]], dust: 1600, seed: 3 };
  const raw = field(G), N = raw.length;
  const A0 = new Float32Array(N), K = new Float32Array(N), R = new Float32Array(N), W = new Float32Array(N), PH = new Float32Array(N), KD = new Uint8Array(N);
  let sd = 21; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const EDGE = TAU / 90; // one turn every 90 s at the ring
  for (let i = 0; i < N; i++) {
    const [x, y, r, kd] = raw[i];
    const u = (x - G.cx) / G.rx, v = (y - G.cy) / G.ry;
    K[i] = Math.hypot(u, v); A0[i] = Math.atan2(v, u); R[i] = r; KD[i] = kd; PH[i] = rnd() * TAU;
    W[i] = EDGE * Math.pow(Math.max(K[i], 0.3), -1.5) * (0.9 + rnd() * 0.2); // inner faster, each its own speed
  }
  let size = fitCanvas(cv); addEventListener('resize', () => { size = fitCanvas(cv); });
  let T = 0, boost = 0, lastY = scrollY, born = -1;
  const OWN = [-1.72, -1.38, -1.02, -0.7];
  const bucket = [[], [], [], []]; // back, mid, front, dust
  function draw(t, dt) {
    const { w, h, dpr } = size;
    const s = Math.max(w / G.W, h / G.H), ox = (w - G.W * s) / 2, oy = (h - G.H * s) / 2;
    boost *= Math.exp(-dt / 0.9);
    T += dt * (1 + boost);
    if (born < 0) born = t;
    const fade = RM ? 1 : clamp((t - born) / 1.4);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    for (const b of bucket) b.length = 0;
    for (let i = 0; i < N; i++) {
      const a = A0[i] + W[i] * T;
      const k = K[i] * (1 + 0.014 * Math.sin(T * 0.22 + A0[i] * 2 + PH[i] * 0.3)); // slow spiral breathing
      const x = G.cx + Math.cos(a) * k * G.rx, y = G.cy + Math.sin(a) * k * G.ry;
      if (y < -10 || y > G.H + 10 || x < -10 || x > G.W + 10) continue;
      const sn = Math.sin(a);
      let r = R[i] * (0.78 + 0.3 * (sn + 1) / 2);
      if (KD[i] === 3) { r *= 0.55 + 0.45 * Math.sin(t * 1.6 + PH[i]); if (r <= 0.05) continue; bucket[3].push(x, y, r); continue; }
      bucket[sn < -0.3 ? 0 : sn < 0.3 ? 1 : 2].push(x, y, r);
    }
    const AL = [0.4, 0.6, 0.85, 0.38];
    for (let b = 0; b < 4; b++) {
      const a = bucket[b]; if (!a.length) continue;
      ctx.globalAlpha = AL[b] * fade; ctx.fillStyle = COB; ctx.beginPath();
      for (let j = 0; j < a.length; j += 3) { ctx.moveTo(a[j] + a[j + 2], a[j + 1]); ctx.arc(a[j], a[j + 1], a[j + 2], 0, TAU); }
      ctx.fill();
    }
    // three owners and the open spot ride the ring at its speed
    OWN.forEach((a0, i) => {
      const a = a0 + EDGE * T, x = G.cx + Math.cos(a) * G.rx, y = G.cy + Math.sin(a) * G.ry;
      ctx.globalAlpha = fade * clamp((t - born - 1 - i * 0.15) / 0.6);
      if (i < 3) {
        ctx.fillStyle = COB; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(36,51,255,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.stroke();
      } else {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
        ctx.setLineDash([2.5, 2.5]); ctx.strokeStyle = COB; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
      }
    });
    ctx.globalAlpha = 1;
  }
  if (RM) setTimeout(() => draw(9, 0), 100); else loopWhileVisible(sec, draw);
  const onScroll = () => {
    const dy = Math.abs(scrollY - lastY); lastY = scrollY;
    boost = Math.min(7, boost + dy * 0.03);
    const b = sec.getBoundingClientRect(), vh = innerHeight;
    const n = Math.round(clamp((vh * 0.78 - b.top - 170) / 340) * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
}

/* ---------- 07 · fundi: the mint orb breathes; a check-in comes in, it thinks (ring turns faster), it re-plans the week ---------- */
{
  const sec = $('#fundi'), stEl = $('#fnSt'), q = $('#fnQ'), a = $('#fnA'), act = $('#fnAct');
  // fundi is one living figure: every dot is always moving. the ring flows and breathes, the stem streams
  // up and down like data, and a loose swarm keeps leaving one part of the Φ to join another
  const orb = (() => {
    const cv = $('#fnOrb'), ctx = cv.getContext('2d');
    let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    const gs = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const NR = 900, NS = 520, NW = 380, N = NR + NS + NW;
    const P = Array.from({ length: N }, (_, i) => {
      const kind = i < NR ? 0 : i < NR + NS ? 1 : 2, k = 1 + gs() * 0.07;
      return {
        kind, a: rnd() * TAU, k, w: (0.55 + rnd() * 0.3) / Math.pow(k, 1.5), ph: rnd() * TAU,
        v: rnd(), vs: (rnd() < 0.62 ? -1 : 1) * (0.08 + rnd() * 0.14), xo: gs(), r: 0.3 + rnd() * 0.5,
        sx: gs() * 1.6, sy: gs() * 1.6, dl: rnd() * 0.45, x: 0, y: 0, tk: 0, tp: 0, next: 0, orb: 3 + rnd() * 9, os: (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd()), sq: 0.3 + rnd() * 0.5
      };
    });
    let size = fitCanvas(cv), g = {}, form = 0, burst = 0;
    const geo = () => { const { w, h } = size; g = { cx: w / 2, cy: h * 0.5, rx: w * 0.25, ry: w * 0.062, top: h * 0.2, bot: h * 0.8, sw: w * 0.016 }; };
    geo(); addEventListener('resize', () => { size = fitCanvas(cv); geo(); });
    const api = { spin: 0.25, pulse() { burst = 1; } };
    let ang = 0, flow = 0;
    // where a point of the figure sits right now: ring (by angle) or stem (by height)
    const ringAt = (a, k, t) => {
      const kk = k + 0.035 * Math.sin(a * 3 + t * 1.1) + 0.02 * Math.sin(a * 5 - t * 1.7);
      const ry = g.ry * (1 + 0.14 * Math.sin(t * 0.4)), tl = 0.07 * Math.sin(t * 0.27);
      const x = Math.cos(a) * g.rx * kk, y = Math.sin(a) * ry * kk;
      return [g.cx + x * Math.cos(tl) - y * Math.sin(tl), g.cy + x * Math.sin(tl) + y * Math.cos(tl), Math.sin(a)];
    };
    const stemAt = (v, xo, t) => { const y = g.top + v * (g.bot - g.top); return [g.cx + xo * g.sw + Math.sin(y * 0.09 - t * 2.2) * 1.1, y]; };
    const draw = (t, dt) => {
      const { w, h, dpr } = size;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      form = Math.min(1, form + dt / 2.6); burst = Math.max(0, burst - dt / 2.2);
      const sp = api.spin; ang += dt * (0.5 + sp * 0.9); flow += dt * (1 + sp * 1.6);
      const chaos = 0.6 + sp * 0.9 + burst * 6;
      const bands = [[], [], [], []]; // back ring, stem, swarm, front ring
      for (const p of P) {
        let x, y, z = 0, bin;
        if (p.kind === 0) {
          const a = p.a + ang * p.w; [x, y, z] = ringAt(a, p.k, t); bin = z < 0 ? 0 : 3;
        } else if (p.kind === 1) {
          const v = ((p.v + flow * p.vs) % 1 + 1) % 1; [x, y] = stemAt(v, p.xo, t);
          p.fade = Math.min(1, v / 0.08, (1 - v) / 0.08); bin = 1;
        } else {
          // the swarm: each dot picks a spot on the figure, circles it loosely, then moves on to another
          if (t > p.next) { p.tk = rnd() < 0.6 ? 0 : 1; p.tp = rnd(); p.next = t + (2 + rnd() * 4) / (1 + sp * 0.8); }
          let tx, ty;
          if (p.tk === 0) [tx, ty] = ringAt(p.tp * TAU + ang * 0.7, 1, t); else [tx, ty] = stemAt(p.tp, 0, t);
          tx += Math.cos(t * p.os + p.ph) * p.orb; ty += Math.sin(t * p.os + p.ph) * p.orb * p.sq;
          if (!p.x) { p.x = tx; p.y = ty; }
          const f = Math.min(1, dt * 1.4); p.x += (tx - p.x) * f; p.y += (ty - p.y) * f; x = p.x; y = p.y; bin = 2;
        }
        // tiny constant jitter, stronger while fundi thinks
        x += Math.sin(t * 1.7 + p.ph) * 0.35 * chaos; y += Math.cos(t * 1.3 + p.ph * 1.7) * 0.35 * chaos;
        // forming: dots arrive from a loose cloud, each on its own delay; a pulse throws them out a little
        const u = clamp((form - p.dl) / (1 - p.dl)), e = 1 - Math.pow(1 - u, 3), s = (1 - e) + burst * 0.18;
        x += p.sx * g.rx * s; y += p.sy * g.rx * 0.7 * s;
        bands[bin].push(x, y, p.r * (bin === 3 ? 1 + 0.35 * z : bin === 0 ? 0.75 : 1) * (p.fade ?? 1), p.kind);
      }
      ctx.fillStyle = MINT;
      const AL = [0.38, 0.9, 0.5, 1];
      for (let b = 0; b < 4; b++) {
        const B = bands[b]; ctx.globalAlpha = AL[b] * (0.4 + 0.6 * form); ctx.beginPath();
        for (let i = 0; i < B.length; i += 4) { const r = B[i + 2]; if (r < 0.05) continue; ctx.moveTo(B[i] + r, B[i + 1]); ctx.arc(B[i], B[i + 1], r, 0, TAU); }
        ctx.fill();
      }
      // a few bright sparks on the front of the ring
      ctx.fillStyle = '#F2FFF9'; ctx.globalAlpha = 0.9 * form; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = ang * 1.3 + i * TAU / 6, [x, y, z] = ringAt(a, 1, t); if (z > 0.2) { ctx.moveTo(x + 0.8, y); ctx.arc(x, y, 0.8, 0, TAU); } }
      ctx.fill(); ctx.globalAlpha = 1;
    };
    if (RM) { form = 1; setTimeout(() => draw(3, 0.016), 100); } else loopWhileVisible(cv.parentElement, draw);
    return api;
  })();
  // the small fundi mark in the card
  {
    const cv = $('#fnMini'), { w, h, dpr } = fitCanvas(cv), c = cv.getContext('2d');
    c.scale(dpr, dpr); c.fillStyle = MINT;
    for (let i = 0; i < 26; i++) { const t = i / 26 * TAU; c.globalAlpha = 0.55 + 0.45 * Math.max(0, Math.sin(t)); c.beginPath(); c.arc(w / 2 + Math.cos(t) * w * 0.42, h / 2 + Math.sin(t) * h * 0.2, 0.7, 0, TAU); c.fill(); }
    c.globalAlpha = 1; for (let y = 1.5; y < h - 1; y += 1.6) { c.beginPath(); c.arc(w / 2, y, 0.75, 0, TAU); c.fill(); }
  }
  const Q = q.textContent;
  a.innerHTML = a.textContent.split(' ').map(x => `<span class="wd">${x}</span>`).join(' ');
  const aw = $$('.wd', a);
  const state = (txt, cls) => { stEl.textContent = txt; sec.classList.toggle('thinking', cls === 'thinking'); sec.classList.toggle('typing', cls === 'typing'); };
  let vis = false;
  new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; }), { threshold: 0.35 }).observe(sec);
  const until = async () => { while (!vis || document.hidden) await sleep(250); };
  if (RM) { aw.forEach(x => x.classList.add('on')); act.classList.add('on'); }
  else (async () => {
    for (;;) {
      q.textContent = ''; aw.forEach(x => x.classList.remove('on')); act.classList.remove('on');
      state('listening…', 'typing'); orb.spin = 0.25;
      await until(); await sleep(700);
      for (let i = 1; i <= Q.length; i++) { q.textContent = Q.slice(0, i); await sleep(34); }
      await sleep(400);
      state('thinking…', 'thinking'); orb.spin = 2.4; orb.pulse();
      await sleep(2200);
      state('writing…'); orb.spin = 0.8;
      for (const x of aw) { x.classList.add('on'); await sleep(65); }
      await sleep(350); act.classList.add('on');
      state('ready'); orb.spin = 0.25;
      await sleep(5200);
    }
  })();
}

/* ---------- 08 · your idea: one continuous flow. loose dust streams into the team ring around the phone,
   turns with it, and peels off the ring on the right into seven ordered lanes. the scroll pushes the lanes out ---------- */
{
  const host = $('#jx8'), cv = $('#jxCv'), ctx = cv.getContext('2d');
  let size = fitCanvas(cv);
  let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  let D = [], S = [], RG = [], LN = [], geo = {};
  function build() {
    size = fitCanvas(cv); sd = 7;
    const { w, h } = size, phone = $('.jx8 .phone');
    let cy = h * 0.47;
    if (phone) { const pb = phone.getBoundingClientRect(), cb = cv.getBoundingClientRect(); cy = pb.top - cb.top + pb.height * 0.47; }
    const cx = w / 2, rx = Math.min(380, w * 0.38), ry = Math.min(100, rx * 0.27);
    geo = { w, h, cx, cy, rx, ry };
    D = Array.from({ length: Math.round(w * 0.7) }, () => {
      const x = rnd() * (cx - rx * 0.9), g = (rnd() + rnd() + rnd()) / 3 - 0.5;
      return { x, y: cy + g * h * (0.9 - x / w * 0.6), r: 0.35 + rnd() * 0.55, p: rnd() * TAU, v: 4 + rnd() * 8 };
    });
    S = Array.from({ length: 36 }, () => {
      const x0 = w * 0.03 + rnd() * (cx - rx - w * 0.06), y0 = cy + (rnd() - 0.5) * h * 0.55;
      const th = Math.PI * (0.72 + rnd() * 0.56), x3 = cx + Math.cos(th) * rx, y3 = cy + Math.sin(th) * ry;
      return { x0, y0, x1: x0 + (x3 - x0) * 0.45, y1: y0 + (rnd() - 0.5) * 60, x2: x3 - 70, y2: y3 + (rnd() - 0.5) * 20, x3, y3, o: rnd(), sp: 0.06 + rnd() * 0.05 };
    });
    RG = Array.from({ length: 1600 }, () => {
      const t = rnd() * TAU, j = (rnd() + rnd() - 1) * (0.05 + 0.05 * Math.abs(Math.cos(t)));
      return { t, k: 1 + j, r: 0.35 + rnd() * 0.6, w: 0.16 * (0.85 + rnd() * 0.3) / Math.pow(1 + j, 1.5) };
    });
    // each lane leaves the ring at its own angle on the right side and straightens out
    // every lane is one path: the dots ride the ring a while, spiral outwards, then peel off into a row
    const gapY = Math.min(15, ry * 0.3), x0 = cx + rx + 40;
    LN = Array.from({ length: 7 }, (_, i) => {
      const a0 = -0.85 + i * 0.1, a1 = a0 + 0.7, ly = cy + 52 + i * gapY, pts = []; // rows run under the week 8 label, never through it
      for (let j = 0; j <= 40; j++) { const u = j / 40, a = a0 + (a1 - a0) * u, k = 1 + 0.16 * u * u; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
      // leave along the ring's tangent and ease into the row
      const [ex, ey] = pts[pts.length - 1], ta = a1, tx = -Math.sin(ta) * rx, ty = Math.cos(ta) * ry, tl = Math.hypot(tx, ty);
      const c1x = ex + tx / tl * 50, c1y = ey + ty / tl * 50;
      for (let j = 1; j <= 30; j++) { const u = j / 30, m = 1 - u; pts.push([m * m * m * ex + 3 * m * m * u * c1x + 3 * m * u * u * (x0 - 20) + u * u * u * x0, m * m * m * ey + 3 * m * m * u * c1y + 3 * m * u * u * ly + u * u * u * ly]); }
      pts.push([w + 40, ly]);
      const L = [0]; for (let j = 1; j < pts.length; j++) L.push(L[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
      const ride = L[40], peel = L[70];
      const n = Math.round(L[L.length - 1] / 4.5);
      return { pts, L, ride, peel, x0, ly, P: Array.from({ length: n }, () => ({ o: rnd(), vk: 0.9 + rnd() * 0.2, j: (rnd() - 0.5) * 2.2, r: 0.4 + rnd() * 0.5 })) };
    });
  }
  build(); addEventListener('resize', build);
  let sp = 0;
  const onScroll = () => { const b = host.getBoundingClientRect(); sp = clamp((innerHeight - b.top) / (innerHeight + b.height)); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const bez = (s, u) => { const m = 1 - u; return [m * m * m * s.x0 + 3 * m * m * u * s.x1 + 3 * m * u * u * s.x2 + u * u * u * s.x3, m * m * m * s.y0 + 3 * m * m * u * s.y1 + 3 * m * u * u * s.y2 + u * u * u * s.y3]; };
  function draw(t) {
    const { w, h, dpr } = size, { cx, cy, rx, ry } = geo;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = COB;
    const dot = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); };
    const speed = 1 + sp * 1.5;
    ctx.globalAlpha = 0.42; ctx.beginPath();
    const span = cx - rx * 0.9;
    for (const d of D) { const x = (d.x + t * d.v) % span, y = d.y + Math.sin(t * 0.6 + d.p) * 3; dot(x, y, d.r * (0.6 + 0.4 * Math.sin(t * 1.3 + d.p))); }
    ctx.fill();
    ctx.globalAlpha = 0.75; ctx.beginPath();
    for (const s of S) for (let j = 0; j < 16; j++) { const u = (s.o + j / 16 + t * s.sp * speed) % 1; const [x, y] = bez(s, u); dot(x, y, 0.35 + u * 0.6); }
    ctx.fill();
    ctx.globalAlpha = 0.85; ctx.beginPath();
    for (const g of RG) { const a = g.t + t * g.w * speed, x = cx + Math.cos(a) * rx * g.k, y = cy + Math.sin(a) * ry * g.k; dot(x, y, g.r * (0.8 + 0.25 * Math.sin(a))); }
    ctx.fill();
    // lanes: the ring's own dots keep riding it, drift outwards and peel off into rows; the scroll pushes the rows further out
    ctx.globalAlpha = 1; ctx.beginPath();
    const at = (Ln, d) => { const { pts, L } = Ln; let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] < d) lo = m; else hi = m; } const u = (d - L[lo]) / (L[hi] - L[lo] || 1); return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * u, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * u]; };
    for (const Ln of LN) {
      const reach = Ln.x0 + (w - 30 - Ln.x0) * clamp(0.4 + sp * 1.3), Lt = Ln.L[Ln.L.length - 1];
      for (const q of Ln.P) {
        const d = (q.o * Lt + t * 46 * speed * q.vk) % Lt;
        let [x, y] = at(Ln, d);
        const k = d < Ln.ride ? d / Ln.ride * 0.5 : d < Ln.peel ? 0.5 + (d - Ln.ride) / (Ln.peel - Ln.ride) * 0.5 : 1;
        y += q.j * (1 - k) * 1.5 + Math.sin(t * 1.4 + q.o * 9) * 0.6 * (1 - k);
        let e = (0.55 + 0.45 * k) * (d < 30 ? d / 30 : 1);
        if (x > Ln.x0) e *= clamp((reach - x) / 140);
        if (e > 0.05) dot(x, y, q.r * (0.75 + 0.55 * k) * e);
      }
    }
    ctx.fill(); ctx.globalAlpha = 1;
  }
  if (RM) setTimeout(() => draw(4), 100); else loopWhileVisible(host, draw);
}

/* ---------- 13 · cierre + footer: a giant fine Φ made of galaxy dots behind the links.
   the ring turns at the bottom, the stem is a beam of dots rising to the headline, and the pill holds a tiny galaxy ---------- */
{
  const ft = $('#ft');
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { ft.classList.add('in'); o.disconnect(); } }), { threshold: 0.12 }).observe(ft);
  $$('.cz-w', ft).forEach((el, i) => { el.style.transitionDelay = (i * 0.07) + 's'; });
  let beam = [], geoB = { cx: 0, top: 0, bot: 0 }, sd = 3;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const big = galaxy($('#czGal'), { seed: 31, period: 110, rings: (w, h) => {
    const rx = Math.min(w * 0.47, 660), ry = Math.min(130, rx * 0.2), cy = h - (w < 560 ? 120 : 190);
    const top = (w < 560 ? h * 0.55 : 380);
    sd = 3; beam = Array.from({ length: Math.round((cy - top) * 1.6) }, () => ({ y: rnd(), x: (rnd() + rnd() + rnd() - 1.5) / 1.5, r: 0.35 + rnd() * 0.6, p: rnd() * TAU }));
    geoB = { cx: w / 2, top, bot: cy + ry * 0.9 };
    return [
      { cx: w / 2, cy, rx, ry, n: 5200, thick: 0.03, dust: 0.14, spread: 0.22, r: [0.4, 1.15], alpha: 0.95, tilt: 0 },
      { cx: w / 2, cy, rx: rx * 1.22, ry: ry * 1.3, n: 1600, thick: 0.008, dust: 0.1, spread: 0.1, r: [0.35, 0.8], alpha: 0.45, dir: -1 },
      { cx: w / 2, cy, rx: rx * 1.5, ry: ry * 1.65, n: 1300, thick: 0.006, dust: 0.1, spread: 0.1, r: [0.3, 0.7], alpha: 0.28 }
    ];
  } });
  big.draw = (ctx, T, t, fade) => {
    // the stem: a soft column of dots drifting upward, denser at its core
    const { cx, top, bot } = geoB, L = bot - top;
    ctx.fillStyle = COB; ctx.globalAlpha = 0.8 * fade; ctx.beginPath();
    for (const b of beam) {
      const y = bot - ((b.y + T * 0.025) % 1) * L, q = (bot - y) / L;
      const x = cx + b.x * 9 + Math.sin(t * 0.6 + b.p) * 0.8;
      const r = b.r * (q > 0.92 ? (1 - q) / 0.08 : 1);
      if (r > 0.05) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    }
    ctx.fill(); ctx.globalAlpha = 1;
  };
  galaxy($('#czPill'), { seed: 41, period: 9, scroll: false, rings: (w, h) => [
    { cx: w / 2, cy: h / 2, rx: w * 0.34, ry: h * 0.2, n: 260, thick: 0.05, dust: 0.25, spread: 0.3, r: [0.35, 0.9], alpha: 1 }], color: '#8E98FF' });
}

/* ---------- 12b · waitlist: role, optional idea, founding 100 and a referral link to move up.
   posts to the app's /api/waitlist (origin from <meta name="fundador-api">), keeps the answer in this
   browser so the page remembers you, and passes ?ref= from a friend's link ---------- */
{
  const sec = $('#waitlist'); if (!sec) throw 0;
  const API = (($('meta[name="fundador-api"]') || {}).content || '').replace(/\/$/, '') + '/api/waitlist';
  const form = $('#wqForm'), done = $('#wqDone'), has = $('#wqHas'), idea = $('#wqIdea'), err = $('#wqErr');
  let TAKEN = 63, seen = false;
  const setTaken = n => {
    TAKEN = Math.max(0, Math.min(100, n));
    $('#wqN').textContent = TAKEN; if ($('#wqHero')) $('#wqHero').textContent = TAKEN; if ($('#czLeft')) $('#czLeft').textContent = 100 - TAKEN; if ($('#czTaken')) $('#czTaken').textContent = TAKEN; if ($('#czLeft2')) $('#czLeft2').textContent = 100 - TAKEN;
    const g = $('#g100'); if (g && g.dataset.done) { $$('i', g).forEach((c, i) => c.classList.toggle('tak', i < TAKEN)); if ($('#fmLeft')) $('#fmLeft').textContent = 100 - TAKEN; }
    if (seen) $('#wqBar').style.width = TAKEN + '%';
  };
  setTaken(TAKEN);
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { seen = true; $('#wqBar').style.width = TAKEN + '%'; o.disconnect(); } }), { threshold: 0.3 }).observe(sec);
  // live counter
  fetch(API).then(r => r.ok ? r.json() : null).then(d => { if (d && typeof d.foundingLeft === 'number') setTaken(100 - d.foundingLeft); }).catch(() => {});
  // a friend's link: thefundador.com/?ref=code (kept for the session)
  const refIn = new URLSearchParams(location.search).get('ref');
  try { if (refIn && /^[a-z0-9]{4,32}$/i.test(refIn)) sessionStorage.setItem('fdRef', refIn); } catch (x) { /* ignore */ }
  const ref = () => { try { return sessionStorage.getItem('fdRef') || undefined; } catch (x) { return undefined; } };
  let role = '';
  $$('#wqRole button').forEach(b => b.addEventListener('click', () => { role = b.textContent; $$('#wqRole button').forEach(x => x.setAttribute('aria-checked', x === b)); err.textContent = ''; }));
  $$('#wqNeeds button').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')));
  const syncIdea = () => idea.classList.toggle('on', has.checked);
  has.addEventListener('change', syncIdea);
  // "post your idea" buttons anywhere on the page open the form with the idea switch on
  $$('a[data-idea]').forEach(a => a.addEventListener('click', () => { has.checked = true; syncIdea(); setTimeout(() => $('#wqEmail').focus({ preventScroll: true }), 900); }));
  // the confirmation seal: dots that gather into the Φ inside a ring
  const sealCv = $('#wqCv');
  const drawSeal = () => {
    const { w, h, dpr } = fitCanvas(sealCv), c = sealCv.getContext('2d'); c.scale(dpr, dpr);
    let sd = 4; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    const P = [];
    for (let i = 0; i < 170; i++) P.push([Math.cos(i / 170 * TAU) * .92, Math.sin(i / 170 * TAU) * .92, 1, 0]);
    for (let i = 0; i < 90; i++) P.push([Math.cos(i / 90 * TAU) * .46, Math.sin(i / 90 * TAU) * .14, 2, 0]);
    for (let i = 0; i < 56; i++) P.push([0, -.56 + i / 55 * 1.12, 3, 0]);
    for (let i = 0; i < 110; i++) { const a = rnd() * TAU, d = .72 + rnd() * .14; P.push([Math.cos(a) * d, Math.sin(a) * d, 4, 1]); }
    P.forEach(p => { const a = rnd() * TAU, d = 1 + rnd() * .8; p.push(Math.cos(a) * d, Math.sin(a) * d, rnd() * .4); });
    const t0 = performance.now();
    const fr = now => {
      if (done.hidden) return;
      const lt = (now - t0) / 1000, R = w * .45;
      c.clearRect(0, 0, w, h);
      for (const col of [0, 1]) {
        c.fillStyle = col ? MINT : COB; c.beginPath();
        for (const p of P) {
          if (p[3] !== col) continue;
          const u = clamp((lt - p[6]) / 1.1), e = 1 - Math.pow(1 - u, 3);
          let x = p[0], y = p[1];
          if (p[2] === 1 || p[2] === 4) { const a = lt * (p[2] === 4 ? -.2 : .3), cs = Math.cos(a), sn = Math.sin(a); [x, y] = [x * cs - y * sn, x * sn + y * cs]; }
          else if (p[2] === 2) { const a = Math.atan2(y / .14, x / .46) + lt * .9; x = Math.cos(a) * .46; y = Math.sin(a) * .14; }
          else if (p[2] === 3) y = ((y + .56 + lt * .14) % 1.12) - .56;
          x = x * e + p[4] * (1 - e); y = y * e + p[5] * (1 - e);
          const r = (col ? .55 : .85) * (.4 + .6 * e), X = w / 2 + x * R, Y = h / 2 + y * R;
          c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU);
        }
        c.globalAlpha = col ? .75 : 1; c.fill(); c.globalAlpha = 1;
      }
      if (!RM) requestAnimationFrame(fr);
    };
    requestAnimationFrame(fr);
  };
  const show = d => {
    form.hidden = true; done.hidden = false;
    const link = String(d.shareUrl || '').replace(/^https?:\/\//, '');
    $('#wqPos').textContent = d.position; $('#wqLink').value = link;
    const lab = $('#wqDone .m.c'); if (lab) lab.textContent = d.founding ? 'you’re in · founding 100' : 'you’re in · season i';
    $('#wqMsg').textContent = d.idea ? 'your idea goes live on day one, with its open spots. we’ll email you when your batch opens.' : `we’ll email you when your batch opens. ideas that need ${d.role} will be waiting.`;
    const inv = Math.min(3, d.invited || 0);
    $$('#wqDots i').forEach((x, n) => x.classList.toggle('on', n < inv));
    $('#wqInv').textContent = `${inv} of 3 · +${inv * 10} places`;
    const txt = encodeURIComponent('i just joined the fundador waitlist. join an idea, own an equal part, build a business with an ai lead. get in before the doors open:');
    const url = encodeURIComponent('https://' + link);
    $('#wqX').href = `https://x.com/intent/post?text=${txt}&url=${url}`;
    $('#wqLi').href = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    $('#wqWa').href = `https://wa.me/?text=${txt}%20${url}`;
    drawSeal();
  };
  $('#wqCopy').addEventListener('click', async () => { const b = $('#wqCopy'); try { await navigator.clipboard.writeText('https://' + $('#wqLink').value); } catch (e) { $('#wqLink').select(); } b.textContent = 'copied'; setTimeout(() => { b.textContent = 'copy'; }, 1600); });
  const go = $('#wqForm .wq-go');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#wqEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'add a valid email.'; $('#wqEmail').focus(); return; }
    if (!role) { err.textContent = 'pick what you bring.'; return; }
    const ideaText = has.checked ? $('#wqIdeaT').value.trim() : '';
    const needs = has.checked ? $$('#wqNeeds [aria-pressed="true"]').map(b => b.textContent) : [];
    err.textContent = ''; go.disabled = true; go.textContent = 'joining…';
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, role, idea: ideaText || undefined, ideaSkills: needs.length ? needs : undefined, ref: ref(), website: $('#wqWebsite').value }) });
      if (res.status === 429) throw new Error('too many tries. wait a minute and try again.');
      if (res.status === 400) throw new Error('check your email and try again.');
      if (!res.ok) throw new Error('something went wrong. try again in a moment.');
      const r = await res.json();
      const d = { ...r, email, role, idea: ideaText };
      try { localStorage.setItem('fdWaitlist2', JSON.stringify(d)); } catch (x) { /* private mode */ }
      if (typeof r.foundingLeft === 'number') setTaken(100 - r.foundingLeft);
      show(d);
    } catch (x) {
      err.textContent = x instanceof TypeError ? 'can’t reach fundador right now. try again in a moment.' : x.message;
    } finally { go.disabled = false; go.textContent = 'join the waitlist'; }
  });
  try { const d = JSON.parse(localStorage.getItem('fdWaitlist2') || 'null'); if (d && d.email && d.shareUrl) show(d); } catch (x) { /* ignore */ }
}


/* legal pages live in the app (same origin as the waitlist api) */
{
  const base = ((document.querySelector('meta[name="fundador-api"]') || {}).content || '').replace(/\/$/, '');
  document.querySelectorAll('a[data-app]').forEach(a => { a.href = base + a.getAttribute('href'); });
}

/* someone tried to sign up in the app while it's closed: tell them why they're here */
if (new URLSearchParams(location.search).has('closed')) {
  const f = document.getElementById('wqForm');
  if (f) { const n = document.createElement('p'); n.className = 'm wq-fine'; n.textContent = 'the app opens when the first 100 are in. join the waitlist and we\'ll email you.'; f.prepend(n); }
}
