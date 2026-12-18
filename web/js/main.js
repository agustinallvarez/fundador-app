/* fundador · site behaviour. Each block is self-contained and only runs while its section is on screen. */
import { field, RM } from './halftone.js';
import { lockup } from './logo.js';
import { galaxy } from './galaxy.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const COB = '#2433FF', MINT = '#C8F2D8';

/* visibility helper: returns a getter, fires cb(true|false) on change */
function onScreen(el, cb, threshold = .25) {
  const st = { v: false };
  if (!el) return st;
  new IntersectionObserver(([e]) => { st.v = e.isIntersecting; cb?.(st.v); }, { threshold }).observe(el);
  return st;
}
const until = async st => { while (!st.v || document.hidden) await sleep(250); };

/* ---------- headings: split into lines for the reveal ---------- */
$$('h1,h2').forEach(h => {
  h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map((p, i) => `<span class="ln" style="--i:${i}"><span>${p}</span></span>`).join('');
  h.classList.add('r');
});

/* ---------- reveal on enter ---------- */
const counted = el => $$('[data-n]', el).forEach(n => {
  const to = +n.dataset.n, t0 = performance.now();
  if (RM) return;
  const f = t => { const k = Math.min(1, (t - t0) / 1400); n.textContent = Math.round(to * (1 - (1 - k) ** 3)).toLocaleString('en'); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
});
const rio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); rio.unobserve(e.target); counted(e.target);
  if (e.target.matches('.g100w')) fillGrid();
}), { threshold: .18, rootMargin: '0px 0px -40px 0px' });
$$('.r, .seal:not(#dSeal):not(#srSeal), .hl, .path, .bar:not(#fitb)').forEach(n => rio.observe(n));

/* ---------- nav: scrolled state, active section, mobile menu, smooth anchors ---------- */
{
  const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
  addEventListener('scroll', () => nav.classList.toggle('sc', scrollY > 10), { passive: true });
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'close menu' : 'open menu');
    if (open) $('a', menu).focus({ preventScroll: true });
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width:821px)').addEventListener('change', e => e.matches && setMenu(false));

  const links = $$('.links a[href^="#"]:not(.btn)');
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const alias = { what: 'how', equity: 'how', app: 'how', why: 'fundi', phone: 'journey', seals: 'journey', faq: 'pricing', join: 'pricing', waitlist: 'pricing' };
  const sio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const id = map.has(e.target.id) ? e.target.id : alias[e.target.id];
    links.forEach(a => a.removeAttribute('aria-current'));
    if (id) map.get(id).setAttribute('aria-current', 'true');
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section').forEach(s => sio.observe(s));

  // smooth scroll: Lenis when available, native otherwise
  let lenis = null;
  const startLenis = () => {
    if (RM || !window.Lenis || lenis) return;
    lenis = new Lenis({ lerp: .09, smoothWheel: true });
    const r = t => { lenis.raf(t); requestAnimationFrame(r); }; requestAnimationFrame(r);
    document.documentElement.style.scrollBehavior = 'auto';
  };
  window.Lenis ? startLenis() : addEventListener('load', startLenis);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id === '#') { e.preventDefault(); return; }
    const t = $(id);
    if (!t) return;
    e.preventDefault(); setMenu(false);
    const off = -(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav')) || 68);
    if (lenis) lenis.scrollTo(t, { offset: id === '#top' ? -999 : off, duration: 1.3 });
    else t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
    if (t.tabIndex < 0 && id !== '#top') { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  });
}

/* ---------- lisbon clock ---------- */
{
  const ck = $('#clk');
  const tick = () => { ck.textContent = 'lisbon · ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' }); };
  tick(); setInterval(tick, 20000);
}

/* ---------- 7×7 role glyphs ---------- */
{
  const GL = { post: ['ooooooo', 'o.....o', 'o.ooo.o', 'o.ooo.o', 'o.ooo.o', 'o.....o', 'ooooooo'], join: ['o.o.o.o', '.......', 'o.....o', '.......', 'o.....o', '.......', 'o.o.o.o'], launch: ['....ooo', '.....oo', '....o.o', '...o...', '..o....', '.o.....', 'o......'], fundi: ['...o...', '.ooooo.', 'o..o..o', '.ooooo.', '...o...', '...o...', '..ooo..'],
    equal: ['..ooo..', '.o.o.o.', 'o..o..o', 'ooooooo', 'o..o..o', '.o.o.o.', '..ooo..'],
    team: ['...oooo', '......o', '.....o.', '...oo..', '..o....', '.o.....', 'o......'],
    lead: ['.......', '...o...', '..ooo..', 'ooooooo', '..ooo..', '...o...', '.......'],
    free: ['..ooo..', '.o...o.', 'o.....o', 'o..o..o', 'o.....o', '.o...o.', '..ooo..'],
    discover: ['ooo.ooo', 'o.o.o.o', 'ooo.ooo', '.......', 'ooo.ooo', 'o.o.o.o', 'ooo.ooo'],
    space: ['o.o.o.o', '.......', 'o.o.o.o', '.......', 'o.o.o.o', '.......', 'o.....o'],
    plan: ['ooooooo', 'o.....o', 'ooooooo', 'o.....o', 'ooooooo', 'o.....o', 'ooooooo'],
    checkin: ['ooooooo', 'o.....o', 'o.ooooo', 'o.o....', 'ooo....', 'o......', 'ooooooo'],
    season: ['oooo...', 'oooooo.', 'ooooooo', 'ooooooo', 'oooooo.', 'oooo...', '.......'],
    seal: ['ooooo..', 'o...o..', 'o.o.o..', 'o...o..', 'ooooo..', '.......', '.......'] };
  const DPR = Math.min(2, devicePixelRatio || 1);
  const items = $$('canvas[data-g]').map(cv => ({ cv, g: GL[cv.dataset.g], col: cv.dataset.c || COB }));
  const size = it => { const s = it.cv.getBoundingClientRect().width || 40; it.s = s; it.cv.width = s * DPR; it.cv.height = s * DPR; it.c = it.cv.getContext('2d'); it.c.setTransform(DPR, 0, 0, DPR, 0, 0); };
  const draw = (it, a) => {
    const { c, s, g, col } = it, p = s / 7.6, o = (s - p * 7) / 2;
    c.clearRect(0, 0, s, s);
    g.forEach((row, y) => [...row].forEach((ch, x) => {
      const on = ch === 'o', pulse = !on && Math.sin(a + x + y * 1.7) > .85;
      if (!on && !pulse) return;
      c.fillStyle = on ? col : '#C5C9D2'; c.beginPath(); c.arc(o + x * p + p / 2, o + y * p + p / 2, p * (on ? .36 : .2), 0, 7); c.fill();
    }));
  };
  items.forEach(it => { size(it); draw(it, 0); it.vis = onScreen(it.cv, null, 0); });
  addEventListener('resize', () => items.forEach(it => { size(it); draw(it, 0); }));
  if (!RM) { let a = 0; setInterval(() => { if (document.hidden) return; a += .5; items.forEach(it => it.vis.v && draw(it, a)); }, 260); }
}

/* ---------- halftone fields ---------- */
const PHONE = '(max-width:560px)', TAB = '(max-width:820px)';

/* ---------- mobile: finish the last task, the demo day seal unlocks and lands on the profile ---------- */
{
  const ph = $('#ph'), cf = $('#phCf'), tk = $('#tkLast'), pf = $('.pf'), n = $('#pfN'), ms = $$('#mobSt li');
  const COLS = ['#2433FF', '#4BE3A1', '#FF3B5C', '#0B0B0D', '#A9B0FF'];
  const dots = [];
  for (let i = 0; i < 26; i++) {
    const d = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 110;
    d.style.cssText = `left:50%;top:44%;background:${COLS[i % 5]}`;
    dots.push([d, Math.cos(a) * r, Math.sin(a) * r]); cf.appendChild(d);
  }
  const burst = () => dots.forEach(([d, x, y], i) => d.animate([
    { transform: 'translate(-50%,-50%) scale(0)', opacity: 1 },
    { transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(1)`, opacity: 1, offset: .6 },
    { transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y + 40}px)) scale(.6)`, opacity: 0 }
  ], { duration: 1400, delay: i * 8, easing: 'cubic-bezier(.2,.8,.2,1)' }));
  const set = (s, step, got) => {
    ph.dataset.s = s; tk.classList.toggle('d', s >= 1);
    ms.forEach((l, i) => l.classList.toggle('on', i === step));
    pf.classList.toggle('got', got); n.textContent = got ? 15 : 14;
  };
  const st = onScreen(ph, null, .35);
  const lastStep = ms.length - 1;
  if (RM) set(3, lastStep, true);
  else (async () => {
    for (;;) {
      await until(st);
      set(0, 0, false); await sleep(1800);
      set(1, 0, false); await sleep(900);
      set(2, Math.min(1, lastStep), false); burst(); await sleep(1600);
      set(3, Math.min(1, lastStep), false); await sleep(1200);
      set(3, lastStep, true); await sleep(3800);
    }
  })();
}

/* ---------- fundi: the v17 hub around a new orb, a dotted sphere wrapped by the team belt ---------- */
function orbSphere(cv) {
  const ctx = cv.getContext('2d'), DPR = Math.min(2, devicePixelRatio || 1), N = 1300;
  const P = [];
  for (let i = 0; i < N; i++) { // fibonacci sphere
    const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    P.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  const O = { st: 'listening', sp: .18, wave: -1, tx: 0, ty: 0, mx: 0, my: 0, w: 0 };
  const size = () => { const r = cv.getBoundingClientRect(); O.w = r.width; O.h = r.height; cv.width = r.width * DPR; cv.height = r.height * DPR; };
  const L = (() => { const v = [-.45, -.62, .64], n = Math.hypot(...v); return v.map(x => x / n); })();
  const COL = ['#1B25B8', '#2433FF', '#3445FF', '#8F9BFF', '#C8F2D8'];
  const rot = (p, ay, ax) => { // y-rotation then x-tilt
    const ca = Math.cos(ay), sa = Math.sin(ay), x = p[0] * ca + p[2] * sa, z0 = -p[0] * sa + p[2] * ca;
    const cb = Math.cos(ax), sb = Math.sin(ax); return [x, p[1] * cb - z0 * sb, p[1] * sb + z0 * cb];
  };
  const t0 = performance.now(); let ang = 0, last = t0;
  function draw(now) {
    if (!O.w) size(); if (!O.w) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
    const target = { listening: .18, thinking: .6, acting: .32 }[O.st];
    O.sp += (target - O.sp) * (1 - Math.exp(-dt / .8)); ang += O.sp * dt * (RM ? 0 : 1);
    O.mx += (O.tx - O.mx) * .06; O.my += (O.ty - O.my) * .06;
    const W = O.w, H = O.h, cx = W / 2, cy = H / 2, R = Math.min(W, H) * .34 * (1 + Math.sin(t * 1.3) * .012);
    const cell = Math.max(3, R / 27);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    const tilt = -.32 + O.my * .25, yaw = ang + O.mx * .4;
    const wave = O.wave >= 0 ? (now - O.wave) / 1000 : -1; if (wave > 2.4) O.wave = -1;
    const paths = COL.map(() => new Path2D());
    // belt: a tilted ellipse around the sphere; back half drawn first
    const belt = [], BN = 120, bt = -.2, br = 1.62, bry = .42;
    for (let k = 0; k < BN; k++) {
      const a = k / BN * 6.2832 - ang * .7, x = Math.cos(a) * br, z = Math.sin(a), y = Math.sin(a) * bry;
      belt.push([cx + (x * Math.cos(bt) - y * Math.sin(bt)) * R, cy + (x * Math.sin(bt) + y * Math.cos(bt)) * R, z]);
    }
    const beltDraw = front => {
      ctx.fillStyle = '#C8F2D8';
      for (const [x, y, z] of belt) { if ((z > 0) !== front) continue; const s = front ? 2.2 : 1.4; ctx.globalAlpha = front ? .85 : .3; ctx.fillRect(x - s / 2, y - s / 2, s, s); }
      // the owners: 3 white squares and 1 open spot
      [0, 30, 60, 90].forEach((k, j) => {
        const [x, y, z] = belt[k]; if ((z > 0) !== front) return;
        const s = (front ? 13 : 9) * (cell / 5.5); ctx.globalAlpha = front ? 1 : .45;
        if (j < 3) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x - s / 2, y - s / 2, s, s); }
        else { ctx.strokeStyle = '#C8F2D8'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]); ctx.strokeRect(x - s / 2, y - s / 2, s, s); ctx.setLineDash([]); }
      });
      ctx.globalAlpha = 1;
    };
    beltDraw(false);
    for (const p of P) {
      const q = rot(p, yaw, tilt); if (q[2] < -.15) continue;
      const nl = Math.max(0, q[0] * L[0] + q[1] * L[1] + q[2] * L[2]);
      let v = .3 + .9 * nl;
      if (O.st === 'thinking') v += .5 * Math.exp(-(((q[1] - Math.sin(t * 2.2) * .9) / .12) ** 2));
      if (wave >= 0) { const d = Math.acos(Math.max(-1, Math.min(1, q[2]))); v += .7 * Math.exp(-(((d - wave * 1.4) / .18) ** 2)); }
      const depth = (q[2] + 1) / 2, s = cell * (.35 + .6 * depth) * (.55 + .45 * Math.min(1, v));
      const ci = v > 1.05 ? 4 : v > .78 ? 3 : v > .45 ? 2 : v > .25 ? 1 : 0;
      paths[ci].rect(cx + q[0] * R - s / 2, cy + q[1] * R - s / 2, s, s);
    }
    COL.forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha = i === 0 ? .7 : 1; ctx.fill(paths[i]); }); ctx.globalAlpha = 1;
    beltDraw(true);
  }
  addEventListener('resize', () => { O.w = 0; });
  if (matchMedia('(hover:hover)').matches && !RM) {
    cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); O.tx = (e.clientX - r.left) / r.width - .5; O.ty = (e.clientY - r.top) / r.height - .5; });
    cv.parentElement.addEventListener('pointerleave', () => { O.tx = O.ty = 0; });
  }
  const vis = onScreen(cv, null, .05);
  const loop = now => { if (vis.v && !document.hidden) draw(now); requestAnimationFrame(loop); };
  if (RM) setTimeout(() => draw(performance.now()), 200); else requestAnimationFrame(loop);
  return { set: s => { if (s === O.st) return; O.st = s; if (s === 'acting') O.wave = performance.now(); } };
}

/* ---------- scroll parallax: visuals drift against the scroll, so every section keeps moving ---------- */
if (!RM) {
  const items = $$('[data-par]').map(el => ({ el, k: +el.dataset.par }));
  let ticking = false;
  const run = () => {
    ticking = false; const vh = innerHeight;
    for (const { el, k } of items) {
      const r = el.parentElement.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) continue;
      const d = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.transform = `translate3d(0,${(d * k * 100).toFixed(1)}px,0)`;
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true }); run();
}


/* ---------- scroll progress of a tall section: 0 when its top reaches the top of the screen, 1 when its end does ---------- */
const prog = el => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; return Math.min(1, Math.max(0, -r.top / Math.max(1, span))); };
const clamp01 = v => Math.min(1, Math.max(0, v));
const onScrollRaf = fn => { let tk = false; const run = () => { tk = false; fn(); }; addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(run); } }, { passive: true }); addEventListener('resize', run); run(); };

/* ---------- 03 · equity: one ring, split into equal arcs as each owner joins ---------- */
{
  const E = $('#eqr'), svg = $('#eqArcs'), nodesEl = $('#eqNodes');
  const P = [['tomas', 'tomás', 'had the idea'], ['maya', 'maya', 'design'], ['leo', 'leo', 'dev'], ['sam', 'sam', 'growth']];
  const COL = ['#2433FF', '#5B67FF', '#8F98FF', '#B9BFFF'];
  nodesEl.innerHTML = P.map(([f, n, r]) => `<div class="eqn"><img class="av" src="img/${f}.jpg" alt="" width="44" height="44" loading="lazy"><span><b>${n}</b><span class="m">${r}</span></span></div>`).join('');
  const nodes = $$('.eqn', nodesEl);
  let geo = null, n = 1;
  const pt = a => [geo.cx + Math.cos(a) * geo.rx, geo.cy + Math.sin(a) * geo.ry];
  const ang = (i, k) => -Math.PI / 2 + i * 2 * Math.PI / k;
  const draw = () => {
    if (!geo) return;
    svg.setAttribute('viewBox', `0 0 ${geo.w} ${geo.h}`);
    let h = '';
    for (let i = 0; i < n; i++) {
      const a0 = ang(i, n) + .13, a1 = ang(i + 1, n) - .13; let d = '';
      // the arc is printed in dots, like the figma: two loose rows of round dots of varying size
      const len = (a1 - a0) * (geo.rx + geo.ry) / 2, m = Math.max(6, Math.round(len / 13));
      for (let j = 0; j <= m; j++) {
        const a = a0 + (a1 - a0) * j / m, [x, y] = pt(a), nx = Math.cos(a) / geo.rx, ny = Math.sin(a) / geo.ry, nl = Math.hypot(nx, ny);
        const hsh = Math.sin(j * 12.9898 + i * 78.233) * 43758.5453, rr = hsh - Math.floor(hsh);
        const off = (j % 2 ? 1 : -1) * 4, r = 1.8 + rr * 3.6;
        d += `<circle cx="${(x + nx / nl * off).toFixed(1)}" cy="${(y + ny / nl * off).toFixed(1)}" r="${r.toFixed(2)}"/>`;
        if (rr > .72) d += `<circle cx="${(x - nx / nl * off * 2.6).toFixed(1)}" cy="${(y - ny / nl * off * 2.6).toFixed(1)}" r="1.1"/>`;
      }
      const [lx, ly] = pt((a0 + a1) / 2), out = 1.16, tx = geo.cx + (lx - geo.cx) * out, ty = geo.cy + (ly - geo.cy) * out;
      h += `<g class="eqd">${d}</g><text x="${tx}" y="${ty}">${Math.round(1000 / n) / 10}%</text>`;
    }
    svg.innerHTML = h;
    nodes.forEach((e, i) => { const on = i < n, [x, y] = pt(ang(on ? i : 0, on ? n : 1)); e.style.left = x + 'px'; e.style.top = y + 'px'; e.classList.toggle('on', on); e.classList.toggle('lb', on && x < geo.cx - 4); });
  };
  const eg = galaxy($('#cEqR'), { seed: 5, period: 60, rings: (w, h) => {
    geo = { w, h, cx: w * .5, cy: h * .47, rx: w * .33, ry: h * .28 }; requestAnimationFrame(draw);
    return [{ cx: geo.cx, cy: geo.cy, rx: geo.rx, ry: geo.ry, n: 2600, thick: .022, dust: .16, spread: .16, r: [.45, 1.25], alpha: .95 }];
  } });
  eg.gapW = .11;
  const setGaps = () => { eg.gaps = n > 1 ? Array.from({ length: n }, (_, i) => ang(i, n)) : []; };
  const set = k => { n = k; draw(); setGaps(); $('#eqOn').textContent = k === 1 ? '1 owner · the idea' : `${k} owners · equal parts`; $('#eqP').textContent = Math.round(1000 / k) / 10 + '%'; };
  const st = onScreen(E, null, .3);
  if (RM) set(4);
  else (async () => { for (;;) { set(1); await until(st); await sleep(1600); for (let k = 2; k <= 4; k++) { set(k); await sleep(1900); } await sleep(4800); } })();
}

/* ---------- 04 · how it works: pinned, the scroll plays the three moves.
   each card rises and straightens as its step comes up, a light runs along the line,
   the match score counts up, the seals drop in as stickers and the progress fills ---------- */
{
  const S = $('#how'), steps = $$('.how-step', S), seals = $$('.hw-seal', S), run = $('.hw-run', S), pct = $('#howPct'), pg = $('#howPg'), bar = $('.hw-bar', S), dot = $('#howDot'), sp = $('#howSp');
  galaxy($('#cTrack'), { seed: 9, period: 90, rings: (w, h) => [
    { cx: w * .5, cy: h * 1.7, rx: w * .62, ry: h * 1.45, n: 3400, thick: .012, dust: .2, spread: .05, r: [.4, 1.1], alpha: .9 },
    { cx: w * .42, cy: h * 2.6, rx: w * .78, ry: h * 2.1, n: 3000, thick: .01, dust: .2, spread: .04, r: [.4, 1], alpha: .7, dir: -1 }] });
  const trk = null;
  const big = () => innerWidth > 820;
  const ease = x => 1 - (1 - x) ** 3;
  const upd = () => {
    const k = big() ? prog(S) : 1;
    const o = [clamp01((k - .02) / .18), clamp01((k - .3) / .18), clamp01((k - .58) / .18)].map(ease);
    steps.forEach((s, i) => { s.style.setProperty('--o', o[i]); s.classList.toggle('on', o[i] > .6 && (i === 2 || o[i + 1] < .6)); });
    seals[0].style.setProperty('--so', ease(clamp01((k - .44) / .08)));
    seals[1].style.setProperty('--so', ease(clamp01((k - .8) / .08)));
    run.style.setProperty('--k', clamp01(k / .9));
    pct.textContent = Math.round(92 * ease(clamp01((k - .32) / .2)));
    const p = ease(clamp01((k - .62) / .3)); pg.textContent = Math.round(64 * p); bar.style.setProperty('--pg', p);
    const full = k > .82; dot.classList.toggle('f', full); sp.textContent = full ? '4 of 4 spots · full team' : '3 of 4 spots';
    if (trk) trk.base.pan.x = .18 - k * .36;
  };
  onScrollRaf(upd);
}

/* ---------- 05 · the app: the whole flow in one 40 s screen recording.
   find a project → apply → accepted → the team chat (fundi does the intros and books the first call)
   → the first call, led by fundi → the plan for week 1, agreed by all four owners ---------- */
galaxy($('#cHorizon'), { seed: 13, period: 100, rings: (w, h) => [{ cx: w * .5, cy: h * 1.55, rx: w * .5, ry: h * 1.2, n: 2400, thick: .012, dust: .22, spread: .06, r: [.35, .95], alpha: .7 }] });
{
  const aw = $('#aw'), cur = $('#awCur'), chs = $$('.chs .ch', $('#app')), D = 40, body = $('.aw-body', aw);
  const vp = document.createElement('div'); vp.className = 'aw-vp'; body.before(vp); vp.appendChild(body); const awj = $('.awj', aw); if (awj) vp.appendChild(awj);
  // [time, state, chapter, cursor target, click, camera target, zoom]
  const TL = [
    [0, 0, 0, '.aw-h', 0, null, 1],
    [1.4, 0, 0, '#icH', 0, '.aw-list', 1.12],
    [2.6, 0, 0, '#btnView', 1, '#icH', 1.36],
    [3.5, 1, 0, '.p-idea .aw-t', 0, '.aw-det', 1.12],
    [4.9, 1, 0, '#ownOpen', 0, '.own', 1.5],
    [6.6, 2, 1, '#apl', 0, '.p-idea', 1.18],
    [10, 2, 1, '#btnApply', 0, '#btnApply', 1.38],
    [11, 3, 1, '#btnApply', 1, '.p-idea', 1.14],
    [13, 4, 2, '.aw-nav[data-nav="inbox"]', 0, null, 1],
    [17, 5, 3, '.aw-nav[data-nav="projects"]', 1, null, 1],
    [18.6, 5, 3, '#msgs', 0, '.aw-chat', 1.15],
    [24.4, 6, 3, '#btnCal', 0, '#btnCal', 1.28],
    [25.4, 6, 3, '#btnCal', 1, '#btnCal', 1.28],
    [26.8, 7, 4, '.vids', 0, '.aw-call', 1.1],
    [29.5, 7, 4, '.agenda', 0, '.agenda', 1.35],
    [33.4, 8, 5, '.pl1 li.you', 0, '.aw-plan', 1.25],
    [36.6, 8, 5, '.aw-plan .fn', 0, '.aw-plan .fn', 1.4],
    [39, 8, 5, '.aw-plan .fn', 0, null, 1], [D, 8, 5]
  ];
  const CH = [0, 6.6, 13, 17, 26.8, 33.4, D];
  const URL = ['discover', 'harvest', 'harvest/apply', 'harvest/apply', 'harvest', 'harvest/chat', 'harvest/chat', 'harvest/call', 'harvest/plan'];
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let t = 0, last = -1, lastCh = -1, paused = false, tp = 0, Z = 1;
  const vis = onScreen(aw, null, .3);
  const TAU = Math.PI * 2;
  const local = el => { const b = body.getBoundingClientRect(), r = el.getBoundingClientRect(), z = new DOMMatrix(getComputedStyle(body).transform).a || 1; return { x: (r.left - b.left) / z, y: (r.top - b.top) / z, w: r.width / z, h: r.height / z }; };
  const cam = (sel, z) => {
    const W = body.offsetWidth, H = body.offsetHeight, el = sel && $(sel, aw);
    if (innerWidth <= 820) z = 1 + (z - 1) * .5;
    let tx = 0, ty = 0;
    if (el && z > 1) { const r = local(el); tx = W / 2 - (r.x + r.w / 2) * z; ty = H / 2 - (r.y + r.h / 2) * z; }
    tx = Math.min(0, Math.max(W - W * z, tx)); ty = Math.min(0, Math.max(H - H * z, ty));
    Z = z; body.style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
  };
  const move = sel => { const el = sel && $(sel, aw); if (!el) return; const r = local(el); cur.style.transform = `translate(${r.x + r.w * .6}px,${r.y + r.h * .55}px) scale(${1 / Z})`; };
  const click = () => { cur.classList.remove('clk'); void cur.offsetWidth; cur.classList.add('clk'); };
  const apply = i => {
    const [, s, ch, sel, c, cs, z] = TL[i];
    aw.dataset.s = s; aw.dataset.ch = ch;
    $('#icH').classList.toggle('hot', i === 1 || i === 2);
    $('#dtOpen').classList.toggle('f', s === 4);
    $$('.aw-nav', aw).forEach(n => n.classList.toggle('on', n.dataset.nav === (s >= 5 ? 'projects' : s === 4 ? 'inbox' : 'discover')));
    $('#awUrl').textContent = URL[s];
    aw.classList.toggle('cal', i >= 13 && s === 6);
    chs.forEach((b, k) => { b.classList.toggle('on', k === ch); b.setAttribute('aria-selected', k === ch); });
    if (ch !== lastCh) { if (lastCh >= 0) { aw.classList.remove('cut'); void aw.offsetWidth; aw.classList.add('cut'); } lastCh = ch; }
    if (z != null) cam(cs, z);
    move(sel); if (c) setTimeout(click, 700);
  };
  // continuous details, all derived from t so seeking stays exact
  const head = $('.aw-h', aw), HEAD = head.textContent;
  const NOTE = 'hi tomás! i shipped two agri-tech products and i’d love to design harvest’s onboarding. 15 h a week.';
  const note = $('#aplTxt'), msgs = $$('#msgs .mg'), MT = [17.6, 19.2, 20.5, 21.8, 23.2];
  const ag = $$('#agenda li'), AT = [27.4, 28.9, 30.4, 31.9], say = $('#agSay');
  const SAY = ['“first, roles. tomás leads customers, leo the product.”', '“the goal for the season: 10 paying farms by demo day.”', '“week 1: one task each, small enough to finish.”', '“next check-in: monday 10:00. i’ll follow up.”'];
  const pl = $$('#pl1 li'), PT = [28.3, 29.8, 31.3, 32.8], vids = $$('.vd', aw), ctm = $('#callT');
  // the join moment: the app holds still while a seal forms out of loose dots; drawn from t so it stays seekable
  const seal = (() => {
    const cv = $('#awjCv'), c = cv.getContext('2d'); let S = 0;
    let sd = 9; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    const P = [];
    const add = (n, f, col, r) => { for (let i = 0; i < n; i++) { const [x, y, g] = f(i / n); const a = rnd() * TAU, d = .9 + rnd() * .9; P.push({ x, y, g, col, r: r * (.8 + rnd() * .4), sx: Math.cos(a) * d, sy: Math.sin(a) * d, dl: rnd() * .4 }); } };
    add(220, u => [Math.cos(u * TAU) * .9, Math.sin(u * TAU) * .9, 1], 0, .95);           // outer ring, turns
    add(130, u => [Math.cos(u * TAU) * .74, Math.sin(u * TAU) * .74, -1], 1, .7);          // inner ring, turns back
    add(120, u => [Math.cos(u * TAU) * .44, Math.sin(u * TAU) * .13, 2], 0, .9);           // Φ orbit
    add(70, u => [0, -.5 + u, 3], 0, .9);                                                  // Φ stem
    add(160, () => { const a = rnd() * TAU, d = .78 + rnd() * .26; return [Math.cos(a) * d, Math.sin(a) * d, 4]; }, 1, .45); // mint dust between the rings
    const sz = () => { const b = cv.getBoundingClientRect(); if (!b.width) return 0; const dpr = Math.min(2, devicePixelRatio || 1); cv.width = b.width * dpr; cv.height = b.height * dpr; S = b.width; c.setTransform(dpr, 0, 0, dpr, 0, 0); return S; };
    return lt => {
      if (!S && !sz()) return;
      const R = S * .46, m = S / 2;
      c.clearRect(0, 0, S, S);
      for (const col of [0, 1]) {
        c.fillStyle = col ? '#4BE3A1' : '#2433FF'; c.beginPath();
        for (const p of P) {
          if (p.col !== col) continue;
          const u = Math.min(1, Math.max(0, (lt - .1 - p.dl) / .9)), e = 1 - Math.pow(1 - u, 3);
          let x = p.x, y = p.y;
          if (p.g === 1 || p.g === 4) { const a = lt * .35 * (p.g === 4 ? .6 : 1), cs = Math.cos(a), sn = Math.sin(a); [x, y] = [x * cs - y * sn, x * sn + y * cs]; }
          else if (p.g === -1) { const a = -lt * .25, cs = Math.cos(a), sn = Math.sin(a); [x, y] = [x * cs - y * sn, x * sn + y * cs]; }
          else if (p.g === 2) { const a = Math.atan2(y / .13, x / .44) + lt * .9; x = Math.cos(a) * .44; y = Math.sin(a) * .13; }
          else if (p.g === 3) { y = ((y + .5 + lt * .12) % 1) - .5; }
          x = x * e + p.sx * (1 - e); y = y * e + p.sy * (1 - e);
          const r = p.r * (p.g === 2 ? 1 + .4 * Math.sin(Math.atan2(p.y / .13, p.x / .44) + lt * .9) : 1) * (.4 + .6 * e);
          const X = m + x * R, Y = m + y * R; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU);
        }
        c.globalAlpha = col ? .8 : 1; c.fill();
      }
      c.globalAlpha = 1;
    };
  })();
  const details = () => {
    const n = Math.round(Math.min(1, t / 1.3) * HEAD.length);
    head.innerHTML = HEAD.slice(0, n) + (t < 1.6 ? '<i class="tcur"></i>' : '');
    const k = Math.min(1, Math.max(0, (t - 6.9) / 2.8));
    note.innerHTML = NOTE.slice(0, Math.round(k * NOTE.length)) + (t > 6.6 && t < 10 ? '<i class="tcur"></i>' : '');
    msgs.forEach((m, j) => m.classList.toggle('in', t >= MT[j]));
    let a = -1; ag.forEach((li, j) => { if (t >= AT[j]) a = j; });
    ag.forEach((li, j) => { li.classList.toggle('on', j === a && t < 33.4); li.classList.toggle('d', j < a || t >= 33.4); });
    if (a >= 0) say.textContent = SAY[a];
    pl.forEach((li, j) => { li.classList.toggle('in', t >= PT[j]); li.classList.toggle('ag', t >= 33.8 + j * .4); });
    const ct = Math.max(0, t - 26.8) * 21; ctm.textContent = `${String(Math.floor(ct / 60)).padStart(2, '0')}:${String(Math.floor(ct % 60)).padStart(2, '0')}`;
    const sp = Math.floor(t / 1.6) % 4; vids.forEach((v, j) => v.classList.toggle('talk', j === sp));
    const si = t >= 13.4 && t < 16.8; aw.classList.toggle('sealin', si); if (si) seal(t - 13.4);
  };
  const render = () => {
    let i = 0; while (i < TL.length - 1 && TL[i + 1][0] <= t) i++;
    if (i !== last) { last = i; apply(i); }
    details();
    const k = t / D; $('#plF').style.width = k * 100 + '%'; $('#plK').style.left = k * 100 + '%';
    $('#plT').textContent = `${fmt(t)} / ${fmt(D)}`;
    chs.forEach((b, j) => b.style.setProperty('--p', Math.min(1, Math.max(0, (t - CH[j]) / (CH[j + 1] - CH[j])))));
  };
  const seek = s => { t = Math.max(0, Math.min(D - .01, s)); last = -1; render(); };
  chs.forEach((b, j) => b.addEventListener('click', () => seek(CH[j] + .01)));
  $('#plR').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * D); });
  $('#plBtn').addEventListener('click', () => { paused = !paused; aw.classList.toggle('paused', paused); $('#plBtn').setAttribute('aria-label', paused ? 'play the tour' : 'pause the tour'); });
  addEventListener('resize', () => { last = -1; render(); });
  window.__tour = seek;
  if (RM) { paused = true; aw.classList.add('paused'); seek(34.5); }
  else {
    const loop = now => {
      const dt = Math.min(.1, (now - (tp || now)) / 1000); tp = now;
      if (!paused && vis.v && !document.hidden) { t += dt; if (t >= D) { t = 0; last = -1; lastCh = -1; } render(); }
      requestAnimationFrame(loop);
    };
    render(); requestAnimationFrame(loop);
  }
}

/* ---------- 06 · why: a pinned story. the intro, then one reason per screen;
   the big square glyph rebuilds itself for each reason ---------- */
{
  const S = $('#why'), intro = $('#wyIntro'), sc = $('#wySc'), arts = $$('.wy-s', S), bars = $$('.wy-bars i', S), num = $('#wyN');
  // one fixed set of mint dots that always rebuilds the same four rounded line figures
  const NP = 1300, NH = 4200, TAU = Math.PI * 2;
  const seg = (out, list, n) => { // spread n points along polylines in proportion to their length
    const L = list.map(pl => { let l = 0; for (let i = 1; i < pl.length; i++) l += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]); return l; });
    const tot = L.reduce((x, y) => x + y, 0);
    list.forEach((pl, j) => {
      const m = j === list.length - 1 ? n - out.length : Math.round(n * L[j] / tot);
      for (let q = 0; q < m; q++) {
        let d = (q + .5) / m * L[j];
        for (let i = 1; i < pl.length; i++) { const sl = Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]); if (d <= sl || i === pl.length - 1) { const u = Math.min(1, d / sl); out.push([pl[i - 1][0] + (pl[i][0] - pl[i - 1][0]) * u, pl[i - 1][1] + (pl[i][1] - pl[i - 1][1]) * u]); break; } d -= sl; }
      }
    });
    return out;
  };
  const arc = (cx, cy, rx, ry, a0, a1, rot = 0, k = 64) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / k, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; });
  const line = (x0, y0, x1, y1) => [[x0, y0], [x1, y1]];
  const gp = .2; // the gap between the four equal parts
  const SH = [
    // own an equal part: one ring made of four equal arcs, each with its owner at the tip
    seg([], [0, 1, 2, 3].flatMap(q => { const a0 = -Math.PI / 2 + q * TAU / 4 + gp / 2, a1 = a0 + TAU / 4 - gp; return [arc(0, 0, .8, .8, a0, a1, 0, 40), arc(Math.cos(a1) * .8, Math.sin(a1) * .8, .075, .075, 0, TAU, 0, 20)]; }).concat([arc(0, 0, .42, .42, 0, TAU, 0, 90)]), NP),
    // a team that finishes: four owners on one shared orbit
    seg([], [arc(0, 0, .8, .8, 0, TAU, 0, 120), arc(0, -.8, .17, .17, 0, TAU), arc(.8, 0, .17, .17, 0, TAU), arc(0, .8, .17, .17, 0, TAU), arc(-.8, 0, .17, .17, 0, TAU)], NP),
    // an ai lead: a small core with two orbits around it
    seg([], [arc(0, 0, .88, .3, 0, TAU, .5, 120), arc(0, 0, .88, .3, 0, TAU, -.5, 120), arc(0, 0, .16, .16, 0, TAU), arc(0, 0, .07, .07, 0, TAU, 0, 24)], NP),
    // free to join: an open circle and a dot walking in through the gap
    seg([], [arc(0, 0, .74, .74, -.55, TAU - 1.25, 0, 120), line(.98, -.98, .3, -.3), arc(.2, -.2, .1, .1, 0, TAU, 0, 24)], NP)
  ];
  // match every figure's points to the same dots by angle, so each dot travels a short way
  SH.forEach(sh => sh.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])));
  const cv = $('#cWy'), ctx = cv.getContext('2d'), DPR = Math.min(2, devicePixelRatio || 1);
  const PX = new Float32Array(NP), PY = new Float32Array(NP), FX = new Float32Array(NP), FY = new Float32Array(NP), PH = new Float32Array(NP), SW = new Float32Array(NP);
  for (let i = 0; i < NP; i++) { PX[i] = FX[i] = SH[0][i][0]; PY[i] = FY[i] = SH[0][i][1]; PH[i] = Math.random() * TAU; SW[i] = (Math.random() - .5) * .5; }
  // the halo: tiny dots that float around the figure like a blurred contour; each one follows a dot of the line
  const HA = new Uint16Array(NH), HD = new Float32Array(NH), HG = new Float32Array(NH), HS = new Float32Array(NH), HP = new Float32Array(NH);
  for (let i = 0; i < NH; i++) { HA[i] = Math.random() * NP | 0; const g = Math.abs((Math.random() + Math.random() + Math.random() - 1.5) / 1.5); HD[i] = .012 + g * g * .16 + Math.random() * .02; HG[i] = Math.random() * TAU; HS[i] = (Math.random() < .5 ? -1 : 1) * (.15 + Math.random() * .5); HP[i] = Math.random() * TAU; }
  HD.sort(); // nearer dots first, so the four depth bins below go from the line outwards
  let W = 0, cur = -1, shape = 0, tStart = -9;
  const size = () => { const r = cv.getBoundingClientRect(); W = r.width; cv.width = W * DPR; cv.height = W * DPR; };
  const setG = i => { for (let j = 0; j < NP; j++) { FX[j] = PX[j]; FY[j] = PY[j]; } shape = i; tStart = performance.now() / 1000; };
  const SX = new Float32Array(NP), SY = new Float32Array(NP);
  const draw = now => {
    if (!W) size(); if (!W) return;
    const t = now / 1000, R = W * .42, c = W / 2, sway = Math.sin(t * .2) * .05, cs = Math.cos(sway), sn = Math.sin(sway);
    const u0 = RM ? 1 : Math.min(1, (t - tStart) / 1.6);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, W);
    ctx.fillStyle = '#4BE3A1';
    const T = SH[shape];
    ctx.beginPath();
    for (let i = 0; i < NP; i++) {
      const u = Math.min(1, Math.max(0, u0 * 1.25 - (i % 9) * .03)), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      let x = FX[i] + (T[i][0] - FX[i]) * e, y = FY[i] + (T[i][1] - FY[i]) * e;
      const bend = Math.sin(Math.PI * e) * SW[i]; x += -y * bend; y += x * bend; // dots curve as they travel
      PX[i] = x; PY[i] = y;
      const dx = Math.sin(t * .8 + PH[i]) * .007, dy = Math.cos(t * .7 + PH[i] * 1.3) * .007;
      const rx = (x + dx) * cs - (y + dy) * sn, ry = (x + dx) * sn + (y + dy) * cs;
      SX[i] = c + rx * R; SY[i] = c + ry * R;
      const r = W * (.002 + .0011 * (.5 + .5 * Math.sin(t * 1.3 + PH[i])));
      ctx.moveTo(SX[i] + r, SY[i]); ctx.arc(SX[i], SY[i], r, 0, TAU);
    }
    ctx.globalAlpha = .95; ctx.fill();
    // halo in four depths: the further a dot floats from the line, the smaller and fainter it is
    for (let b = 0; b < 4; b++) {
      ctx.beginPath();
      for (let i = b * NH / 4; i < (b + 1) * NH / 4; i++) {
        const a = HG[i] + t * HS[i], d = HD[i] * (1 + .35 * Math.sin(t * .9 + HP[i])) * R;
        const x = SX[HA[i]] + Math.cos(a) * d, y = SY[HA[i]] + Math.sin(a) * d * .85;
        const r = W * (.0015 - b * .00025);
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
      }
      ctx.globalAlpha = [.7, .5, .32, .18][b]; ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  addEventListener('resize', () => { W = 0; });
  const vis = onScreen(S, null, 0);
  const loop = now => { if (vis.v && !document.hidden) draw(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const upd = () => {
    if (innerWidth <= 0) return;
    const k = prog(S);
    const io = 1 - clamp01((k - .06) / .07); intro.style.setProperty('--io', io); intro.style.setProperty('--iy', (1 - io) * 80);
    sc.style.setProperty('--so', clamp01((k - .1) / .05));
    const i = Math.min(3, Math.max(0, Math.floor((k - .14) / .2)));
    if (i !== cur) { cur = i; setG(i); num.textContent = `0${i + 1} / 04`; }
    arts.forEach((a, j) => { a.classList.toggle('on', j === i && k > .1); a.classList.toggle('past', j < i); });
    bars.forEach((b, j) => b.style.setProperty('--p', clamp01((k - .14 - j * .2) / .2)));
  };
  onScrollRaf(upd);
}


/* ---------- 08 · your idea: the field drifts behind a phone that runs the real flow,
   post → owners join → one chat → the work → live, with the story told underneath ---------- */
{
  const J = $('#jx8');
  const M = [['day 0', 'a sentence', 'one line in your notes. you post it with the skills it needs.'], ['week 1', 'four owners', 'people with the skills you’re missing join. each one owns 25%.'], ['week 1', 'one chat, one plan', 'the owners talk. fundi gives everyone their first task.'], ['weeks 2–7', 'the work, week by week', 'every task moves across the board. fundi handles what slips.'], ['week 8', 'a business', 'harvest is live. 12 farms pay for it. four equal owners.']];
  const scr = $$('.scr', J), tabs = $$('.ph-tab i', J), tk = $$('#jxTicks i'), now = $('.jx8-now');
  const show = k => {
    scr.forEach((e, i) => e.classList.toggle('on', i === k)); tabs.forEach((e, i) => e.classList.toggle('on', i === [0, 1, 2, 3, 0][k])); tk.forEach((e, i) => e.classList.toggle('on', i <= k));
    $('#jxW').textContent = M[k][0]; $('#jxT').textContent = M[k][1]; $('#jxD').textContent = M[k][2];
    now.classList.remove('sw'); void now.offsetWidth; now.classList.add('sw');
  };
  const TXT = 'farm marketplace. small farms sell direct to restaurants.';
  const txt = $('#phTxt'), post = $('#phPost'), toast = $('#phToast'), rows = $$('#pjL li'), segs = $$('#pjBar i'), bubbles = $$('#phChat .bb'), mv = $('#kMv'), done = $('#kDone');
  const reset = () => { txt.textContent = ''; post.classList.remove('go'); toast.classList.remove('in'); rows.forEach(r => r.classList.remove('in')); segs.forEach(s2 => s2.style.flexBasis = '0%'); bubbles.forEach(b2 => b2.classList.remove('in')); mv.classList.remove('dn', 'fly'); };
  const st = onScreen(J, null, .3);
  if (RM) { show(2); txt.textContent = TXT; rows.forEach(r => r.classList.add('in')); bubbles.forEach(b2 => b2.classList.add('in')); }
  else (async () => {
    for (;;) {
      reset(); show(0); await until(st); await sleep(600);
      for (let i = 1; i <= TXT.length; i++) { txt.textContent = TXT.slice(0, i); await sleep(32); }
      await sleep(500); post.classList.add('go'); await sleep(350); toast.classList.add('in'); await sleep(1600);
      show(1); await sleep(500);
      for (let k = 1; k <= 4; k++) { rows[k - 1].classList.add('in'); segs.forEach((s2, i) => s2.style.flexBasis = i < k ? `calc(${100 / k}% - 3px)` : '0%'); await sleep(950); }
      await sleep(900); show(2); await sleep(500);
      for (const b2 of bubbles) { b2.classList.add('in'); await sleep(b2.classList.contains('fd') ? 2400 : 900); }
      await sleep(800); show(3); await sleep(1100); mv.classList.add('fly'); await sleep(700); done.appendChild(mv); mv.classList.remove('fly'); mv.classList.add('dn'); await sleep(2000);
      show(4); await sleep(3800);
      done.parentNode.children[1].insertBefore(mv, done.parentNode.children[1].children[1]);
    }
  })();
}

/* ---------- 10 · seals: the stack opens into a grid, tap a seal to see how it was earned ---------- */
{
  const SEALS = [['join', 'first team', 'join your first team', 's-iii · no. 03120'], ['idea', 'idea posted', 'post your first idea', 's-iv · no. 00812'], ['design', 'design', 'a season as designer', 's-iii · no. 00431'], ['dev', 'dev', 'a season as developer', ''], ['growth', 'growth', 'a season in growth', ''], ['product', 'product', 'a season as pm', 's-iv · no. 00118'], ['ops', 'ops', 'a season in ops', ''], ['fullteam', 'full team', 'fill every spot on your team', 's-iv · no. 00640'], ['checkins', '8 / 8 check-ins', 'never miss a monday', 's-iv · no. 01577'], ['landing', 'landing live', 'put the product online', 's-iv · no. 00977'], ['customer', 'first customer', 'someone pays for it', 's-iv · no. 00203'], ['demoday', 'demo day', 'ship it, live, in 5 minutes', 's-iv · no. 00352'], ['phi', 'season complete', 'finish all 8 weeks', 's-iii · no. 00290'], ['f100', 'founding 100', 'one of the first 100', 'no. 037 / 100']];
  const N = SEALS.length, plate = $('#plate'), stack = $('#stack'), zoom = $('#zoom'), plr = $('#plr');
  stack.innerHTML = SEALS.map(([k, n], i) => `<button class="sl" data-i="${i}" aria-label="${n} seal" style="--r:${((i * 47) % 40) - 20}deg;--x:${((i * 29) % 34) - 17}px;--y:${((i * 53) % 30) - 15}px;z-index:${N - i}"><img src="img/seal_${k}.webp" alt="" loading="lazy"><span class="m">${n}</span></button>`).join('');
  const btns = $$('.sl', stack);
  const layout = () => {
    const W = stack.clientWidth, H = stack.clientHeight;
    const cols = W > 820 ? 7 : W > 520 ? 5 : 4, rows = Math.ceil(N / cols);
    const cw = W / cols, ch = Math.min(H / rows, cw * 1.5), sw = Math.min(96, cw * .74, ch * .62);
    stack.style.setProperty('--sw', sw + 'px');
    btns.forEach((b, i) => { const gx = i % cols, gy = Math.floor(i / cols); b.style.setProperty('--ox', (gx - (cols - 1) / 2) * cw + 'px'); b.style.setProperty('--oy', (gy - (rows - 1) / 2) * ch + 'px'); b.style.setProperty('--gx', gx); b.style.setProperty('--gy', gy); });
  };
  layout(); addEventListener('resize', layout);
  let open = false, last = null;
  const setOpen = v => { open = v; plate.classList.toggle('open', v); plr.textContent = v ? 'tap a seal to see how it was earned' : '14 seals · tap the stack'; };
  const zimg = $('img', zoom);
  const fromTo = src => { const a = src.getBoundingClientRect(), b = zimg.getBoundingClientRect(); return `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px,${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}) rotate(0deg)`; };
  let srcImg = null, busy = 0;
  const show = i => {
    const [k, n, h, sn] = SEALS[i];
    zimg.src = `img/seal_${k}.webp`;
    $('#zn').textContent = `seal · ${String(i + 1).padStart(2, '0')} / ${N}`; $('#zt').textContent = n; $('#zh').textContent = h; $('#zs').textContent = sn ? 'issued ' + sn : 'not earned yet';
    srcImg = $('img', btns[i]);
    zoom.hidden = false; zimg.style.transition = 'none'; zimg.style.transform = 'none'; zimg.style.transform = fromTo(srcImg); srcImg.style.opacity = 0;
    void zimg.offsetWidth;
    requestAnimationFrame(() => { zoom.classList.add('on'); zimg.style.transition = RM ? 'none' : 'transform .95s cubic-bezier(.45,.05,.15,1.04)'; zimg.style.transform = 'rotate(-4deg)'; });
    $('#zx').focus({ preventScroll: true });
  };
  const hide = () => {
    if (zoom.hidden) return;
    zimg.style.transition = RM ? 'none' : 'transform .6s cubic-bezier(.5,0,.2,1)';
    if (srcImg) zimg.style.transform = fromTo(srcImg);
    zoom.classList.remove('on'); clearTimeout(busy);
    busy = setTimeout(() => { zoom.hidden = true; if (srcImg) srcImg.style.opacity = ''; }, RM ? 0 : 600);
    last?.focus({ preventScroll: true });
  };
  stack.addEventListener('click', e => { const b = e.target.closest('.sl'); if (!open) { setOpen(true); return; } if (b) { last = b; show(+b.dataset.i); } });
  $('#zx').addEventListener('click', e => { e.stopPropagation(); hide(); });
  plate.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!zoom.hidden) hide(); else if (open) { setOpen(false); btns[0].focus(); } });
  plate.addEventListener('dblclick', () => { if (zoom.hidden) setOpen(false); });
  // open the stack on its own the first time it is seen, so the grid is never hidden behind a tap
  onScreen(plate, v => { if (v && !open && !plate.dataset.auto) { plate.dataset.auto = 1; setTimeout(() => setOpen(true), 900); } }, .5);
}


/* ---------- 12 · pricing: the founding member banner fills 63 of 100 places, one by one ---------- */
{
  const g = $('#g100'), TAKEN = 63;
  g.innerHTML = Array.from({ length: 100 }, () => '<i></i>').join('');
  const cells = $$('i', g), left = $('#fmLeft');
  onScreen($('#fm'), v => {
    if (!v || g.dataset.done) return; g.dataset.done = 1;
    if (RM) { cells.forEach((c, i) => c.classList.toggle('tak', i < TAKEN)); left.textContent = 100 - TAKEN; return; }
    cells.forEach((c, i) => { if (i < TAKEN) setTimeout(() => { c.classList.add('tak'); left.textContent = 100 - i - 1; }, 300 + i * 22); });
  }, .4);
  left.textContent = 100;
}

{
  const T = Date.UTC(2027, 0, 11, 9, 0, 0), pad = v => String(v).padStart(2, '0');
  const tick = () => { let d = Math.max(0, T - Date.now()) / 1000; const D = Math.floor(d / 86400); d -= D * 86400; const H = Math.floor(d / 3600); d -= H * 3600; const Mi = Math.floor(d / 60), Se = Math.floor(d - Mi * 60);
    $('#cdD').textContent = pad(D); $('#cdH').textContent = pad(H); $('#cdM').textContent = pad(Mi); $('#cdS').textContent = pad(Se); };
  tick(); setInterval(tick, 1000);
}

/* nav goes dark while a night section is under it */
{
  const nav = $('#nav'), dark = $$('section.night');
  const dk = () => { const y = nav.offsetHeight / 2; nav.classList.toggle('dk', dark.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom >= y; })); };
  addEventListener('scroll', dk, { passive: true }); addEventListener('resize', dk); dk();
}
