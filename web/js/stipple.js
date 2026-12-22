// Fine stippled Φ: dots whose density follows light on a 3D ring, plus orbits and dust.
// Same field as the Figma v21.1 render.
export function field(o) {
  let s = o.seed || 7;
  const R = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const { W, H, cx, cy, rx, ry, sw, top, bot } = o;
  const P = []; // [x, y, r, kind, ang, k]
  function body(x, y) {
    const dx = x - cx, dy = y - cy;
    const k = Math.hypot(dx / rx, dy / ry) + 1e-6;
    const g = Math.hypot(dx / (rx * rx), dy / (ry * ry)) / k;
    const dr = (k - 1) / g;
    const th = Math.atan2(dy / ry, dx / rx);
    const swr = sw * (0.75 + 0.45 * Math.abs(Math.cos(th)));
    const tR = dr / (swr / 2);
    let dRing = Math.abs(dr) - swr / 2;
    const L = 0.5 + 0.5 * Math.cos(th - o.lt);
    const tube = Math.sqrt(Math.max(0, 1 - tR * tR));
    const dRingD = (o.fl + (1 - o.fl) * tube * (0.4 + 0.6 * L)) * (dy > 0 ? 1 : o.back);
    if (o.nostem) return [dRing < 0 ? dRingD : 0, dRing, true, th, k];
    const front = dy > 0;
    const sx = (x - cx) / (sw * 0.5);
    let dStem = Math.max(Math.abs(x - cx) - sw * 0.5, Math.max(top - y, y - (bot - sw * 1.7)));
    const dTop = Math.hypot(x - cx, (y - (top + sw * 0.55)) * 0.8) - sw * 0.62;
    const by = bot - sw * 0.95;
    const dBot = Math.abs(Math.hypot(x - cx, (y - by) * 1.1) - sw * 0.82) - sw * 0.2;
    if (!front && Math.abs(x - cx) < sw * 0.5 + o.gap) dRing = Math.max(dRing, (sw * 0.5 + o.gap) - Math.abs(x - cx));
    if (front && Math.abs(dr) < swr / 2 + o.gap) dStem = Math.max(dStem, (swr / 2 + o.gap) - Math.abs(dr));
    const stemD = o.fl + (1 - o.fl) * Math.sqrt(Math.max(0, 1 - sx * sx)) * (sx < 0 ? 1 : 0.7);
    const items = [[dRing, dRingD], [dStem, stemD], [dTop, 0.85], [dBot, 0.75]];
    let d = 1e9, den = 0, ringNear = false;
    for (let i = 0; i < 4; i++) { const [di, de] = items[i]; if (di < d) { d = di; ringNear = i === 0; } if (di < 0) den = Math.max(den, de); }
    return [den, d, ringNear, th, k];
  }
  const c = o.cell;
  for (let y = c / 2; y < H; y += c) for (let x = c / 2; x < W; x += c) {
    const jx = x + (R() - 0.5) * c * 0.9, jy = y + (R() - 0.5) * c * 0.9;
    const [den, d, ring, th, k] = body(jx, jy);
    let p, r;
    if (d < 0) { p = den; r = o.r0 + o.r1 * den * R(); } else { p = o.halo * Math.exp(-d / o.hd); r = o.rd * (0.6 + 0.6 * R()); }
    if (R() < p) P.push([jx, jy, r, d < 0 ? 1 : 0, ring ? th : NaN, k]);
  }
  for (const [sc, n, op] of o.orbits || []) {
    const a0 = R() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * 6.283;
      const x = cx + Math.cos(a) * rx * sc, y = cy + Math.sin(a) * ry * sc * (1 + (sc - 1) * 0.35);
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      if (R() < op * (0.55 + 0.45 * Math.abs(Math.cos(a)))) P.push([x, y, o.rd * (0.7 + 0.5 * R()), 2, NaN, sc]);
    }
  }
  for (let i = 0; i < (o.dust || 0); i++) {
    const a = R() * 6.283, rr = Math.pow(R(), 0.6) * 1.9;
    const x = cx + Math.cos(a) * rx * rr * 1.05, y = cy + Math.sin(a) * ry * rr * 1.9;
    if (x < 0 || x > W || y < 0 || y > H) continue;
    P.push([x, y, o.rd * (0.5 + 0.6 * R()), 3, NaN, 0]);
  }
  return P;
}

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Animated stipple on a canvas. opts: {params, colors:[halo,body,orbit,dust], alphas:[...], fit:'right'|'center'|'bottom', minY, band, mouse, rot:fn, intro}
export function Stipple(cv, opts) {
  const o = opts.params, Wd = o.W, Hd = o.H;
  const raw = field(o).filter(p => opts.minY == null || p[1] > opts.minY);
  const N = raw.length;
  const X = new Float32Array(N), Y = new Float32Array(N), Rr = new Float32Array(N), Kd = new Uint8Array(N), A = new Float32Array(N), Kk = new Float32Array(N);
  const SX = new Float32Array(N), SY = new Float32Array(N), DL = new Float32Array(N), PH = new Float32Array(N);
  let seed = 99; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const order = [0.35, 0.45, 0.15, 0]; // intro delay by kind: halo, body, orbit, dust
  for (let i = 0; i < N; i++) {
    const p = raw[i]; X[i] = p[0]; Y[i] = p[1]; Rr[i] = p[2]; Kd[i] = p[3]; A[i] = p[4]; Kk[i] = p[5];
    const a = rnd() * 6.283, d = 40 + rnd() * 170;
    SX[i] = p[0] + Math.cos(a) * d; SY[i] = p[1] + Math.sin(a) * d * 0.6;
    DL[i] = order[p[3]] + rnd() * 0.55; PH[i] = rnd() * 6.283;
  }
  // galaxy: orbit and dust dots keep turning around the ring, inner ones faster
  const GA = new Float32Array(N), GK = new Float32Array(N), GW = new Float32Array(N), GF = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (Kd[i] === 2) { const k = Kk[i], f = 1 + (k - 1) * .35; GK[i] = k; GF[i] = f; GA[i] = Math.atan2((Y[i] - o.cy) / (o.ry * k * f), (X[i] - o.cx) / (o.rx * k)); }
    else if (Kd[i] === 3) { const u = (X[i] - o.cx) / (o.rx * 1.05), v = (Y[i] - o.cy) / (o.ry * 1.9); GK[i] = Math.hypot(u, v); GF[i] = -1; GA[i] = Math.atan2(v, u); }
    GW[i] = (6.2832 / (opts.period || 90)) * Math.pow(Math.max(0.4, GK[i] || 1), -1.5) * (0.85 + rnd() * 0.3);
  }
  const ctx = cv.getContext('2d');
  let w = 0, h = 0, s = 1, ox = 0, oy = 0, dpr = 1;
  function size() {
    const b = cv.getBoundingClientRect(); w = b.width; h = b.height;
    dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    s = Math.max(w / Wd, h / Hd);
    ox = opts.fit === 'right' ? (opts.ax != null && w < 820 ? w * opts.ax - o.cx * s : w - Wd * s) : (w - Wd * s) / 2;
    oy = opts.fit === 'bottom' ? h - Hd * s : (h - Hd * s) / 2;
  }
  size(); addEventListener('resize', size);
  const m = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
  if (opts.mouse && !RM) {
    const host = opts.host || cv.parentElement;
    host.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); m.tx = (e.clientX - b.left - ox) / s; m.ty = (e.clientY - b.top - oy) / s; });
    host.addEventListener('pointerleave', () => { m.tx = m.ty = -1e4; });
  }
  let t0 = null, vis = false, raf = 0, started = false;
  const ease = x => 1 - Math.pow(1 - x, 3);
  const api = { s: () => s, ox: () => ox, oy: () => oy, toPx: (x, y) => [ox + x * s, oy + y * s], t: 0, onFrame: null, rot: 0 };
  function frame(now) {
    if (t0 === null) t0 = now;
    const t = RM ? 99 : (now - t0) / 1000; api.t = t;
    m.x += (m.tx - m.x) * 0.12; m.y += (m.ty - m.y) * 0.12;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    const intro = opts.intro === false ? 9 : t / 1.4;
    const beta = (t * 6.283 / (opts.bandPeriod || 8)) % 6.283;
    const rot = api.rot;
    const passes = [[], [], [], []], hi = [];
    for (let i = 0; i < N; i++) {
      let px = X[i], py = Y[i];
      if (rot && !isNaN(A[i])) { const a = A[i] + rot, k = Kk[i]; px = o.cx + Math.cos(a) * o.rx * k; py = o.cy + Math.sin(a) * o.ry * k; }
      else if (rot && Kd[i] === 2) { const a = Math.atan2((py - o.cy) / (o.ry * Kk[i] * (1 + (Kk[i] - 1) * .35)), (px - o.cx) / (o.rx * Kk[i])) + rot * 0.6; px = o.cx + Math.cos(a) * o.rx * Kk[i]; py = o.cy + Math.sin(a) * o.ry * Kk[i] * (1 + (Kk[i] - 1) * .35); }
      if (opts.galaxy && (Kd[i] === 2 || Kd[i] === 3)) {
        const a = GA[i] + GW[i] * t, k = GK[i];
        if (GF[i] > 0) { px = o.cx + Math.cos(a) * o.rx * k; py = o.cy + Math.sin(a) * o.ry * k * GF[i]; }
        else { px = o.cx + Math.cos(a) * o.rx * k * 1.05; py = o.cy + Math.sin(a) * o.ry * k * 1.9; }
      }
      let x, y, e;
      if (opts.intro === 'spiral') {
        // dots arrive along the orbit, from a wider and earlier angle, and settle smoothly
        const q = RM ? 1 : Math.min(1, Math.max(0, (t - DL[i] * 1.2) / 2.4));
        if (q <= 0) continue;
        e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        const dx = px - o.cx, dy = py - o.cy, ang = (1 - e) * -1.1, sc = 1 + (1 - e) * 0.35;
        const ux = dx / o.rx, uy = dy / o.ry, cs = Math.cos(ang), sn = Math.sin(ang);
        x = o.cx + (ux * cs - uy * sn) * o.rx * sc; y = o.cy + (ux * sn + uy * cs) * o.ry * sc;
      } else {
        let q = Math.min(1, Math.max(0, (intro * 1.4 - DL[i] * 1.4) / 1.2 + (intro >= 9 ? 1 : 0)));
        if (q <= 0) continue;
        e = ease(q);
        x = SX[i] + (px - SX[i]) * e; y = SY[i] + (py - SY[i]) * e;
      }
      const dA = opts.drift ?? 0.55; x += Math.sin(t * 0.5 + PH[i]) * dA; y += Math.cos(t * 0.45 + PH[i] * 1.3) * dA;
      const dx = x - m.x, dy = y - m.y, d2 = dx * dx + dy * dy;
      if (d2 < 4900) { const d = Math.sqrt(d2) + 0.01, f = (1 - d / 70); x += dx / d * f * f * 16; y += dy / d * f * f * 16; }
      let r = Rr[i];
      let H = 0;
      if (opts.band !== false && !isNaN(A[i])) { let da = Math.abs(((A[i] + rot - beta) % 6.283 + 6.283) % 6.283); if (da > 3.1416) da = 6.283 - da; H = Math.exp(-(da * da) / (opts.bandW || 0.09)); r *= 1 + (opts.bandK ?? 0.55) * H; }
      (H > 0.3 ? hi : passes[Kd[i]]).push(x, y, r * (0.4 + 0.6 * e) * (Kd[i] === 3 && opts.galaxy ? 0.55 + 0.45 * Math.sin(t * 1.3 + PH[i]) : 1));
    }
    const C = opts.colors, AL = opts.alphas;
    for (let k = 0; k < 4; k++) draw(passes[k], C[k], AL[k]);
    draw(hi, opts.hiColor || C[1], 1);
    if (api.onFrame) api.onFrame(t, ctx);
    if (vis) raf = requestAnimationFrame(frame);
  }
  function draw(a, col, al) {
    if (!a.length) return;
    ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath();
    for (let j = 0; j < a.length; j += 3) { ctx.moveTo(a[j] + a[j + 2], a[j + 1]); ctx.arc(a[j], a[j + 1], a[j + 2], 0, 6.2832); }
    ctx.fill(); ctx.globalAlpha = 1;
  }
  new IntersectionObserver(es => {
    for (const en of es) {
      vis = en.isIntersecting;
      if (vis) { if (!started) { started = true; t0 = null; } cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
      else cancelAnimationFrame(raf);
    }
  }, { threshold: opts.threshold || 0.05 }).observe(cv);
  return api;
}
