"use client";
import { useEffect, useRef } from "react";

export type FundiState = "forming" | "thinking" | "writing" | "ready";
const MINT = "#4be3a1";
const TAU = Math.PI * 2;
const SPIN: Record<FundiState, number> = { forming: 0.25, thinking: 2.4, writing: 0.8, ready: 0.25 };

/**
 * Fundi as one living figure of mint dots (web v22, Figma 00b fundi/figure).
 * Ring flows and breathes, the stem streams like data, a loose swarm keeps moving
 * between them. forming = dots arrive from a loose cloud; thinking = the ring turns
 * faster with a pulse; ready = calm. Different from the Φ logo on purpose: tilted,
 * thin, always moving.
 */
export function FundiFigure({ state = "ready", size = 240, className }: { state?: FundiState; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ spin: number; pulse: () => void; reform: () => void } | null>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = size, h = size;
    cv.width = w * dpr;
    cv.height = h * dpr;
    let sd = 5;
    const rnd = () => ((sd = (sd * 16807) % 2147483647), (sd - 1) / 2147483646);
    const gs = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const scale = Math.max(0.35, Math.min(1, size / 360));
    const NR = Math.round(900 * scale), NS = Math.round(520 * scale), NW = Math.round(380 * scale);
    type P = { kind: number; a: number; k: number; w: number; ph: number; v: number; vs: number; xo: number; r: number; sx: number; sy: number; dl: number; x: number; y: number; tk: number; tp: number; next: number; orb: number; os: number; sq: number; fade?: number };
    const P: P[] = Array.from({ length: NR + NS + NW }, (_, i) => {
      const kind = i < NR ? 0 : i < NR + NS ? 1 : 2, k = 1 + gs() * 0.07;
      return { kind, a: rnd() * TAU, k, w: (0.55 + rnd() * 0.3) / Math.pow(k, 1.5), ph: rnd() * TAU, v: rnd(), vs: (rnd() < 0.62 ? -1 : 1) * (0.08 + rnd() * 0.14), xo: gs(), r: (0.3 + rnd() * 0.5) * Math.max(0.8, scale * 1.2), sx: gs() * 1.6, sy: gs() * 1.6, dl: rnd() * 0.45, x: 0, y: 0, tk: 0, tp: 0, next: 0, orb: (3 + rnd() * 9) * scale, os: (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd()), sq: 0.3 + rnd() * 0.5 };
    });
    const g = { cx: w / 2, cy: h * 0.5, rx: w * 0.34, ry: w * 0.085, top: h * 0.12, bot: h * 0.88, sw: w * 0.018 };
    let form = 0, burst = 0, ang = 0, flow = 0;
    const a = { spin: SPIN[state], pulse: () => (burst = 1), reform: () => ((form = 0), (burst = 0)) };
    api.current = a;
    if (state === "forming") a.reform(); else form = 1;

    const ringAt = (an: number, k: number, t: number): [number, number, number] => {
      const kk = k + 0.035 * Math.sin(an * 3 + t * 1.1) + 0.02 * Math.sin(an * 5 - t * 1.7);
      const ry = g.ry * (1 + 0.14 * Math.sin(t * 0.4)), tl = 0.07 * Math.sin(t * 0.27);
      const x = Math.cos(an) * g.rx * kk, y = Math.sin(an) * ry * kk;
      return [g.cx + x * Math.cos(tl) - y * Math.sin(tl), g.cy + x * Math.sin(tl) + y * Math.cos(tl), Math.sin(an)];
    };
    const stemAt = (v: number, xo: number, t: number): [number, number] => {
      const y = g.top + v * (g.bot - g.top);
      return [g.cx + xo * g.sw + Math.sin(y * 0.09 - t * 2.2) * 1.1, y];
    };
    const clamp = (x: number) => Math.max(0, Math.min(1, x));

    const draw = (t: number, dt: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      form = Math.min(1, form + dt / 2.6);
      burst = Math.max(0, burst - dt / 2.2);
      const sp = a.spin;
      ang += dt * (0.5 + sp * 0.9);
      flow += dt * (1 + sp * 1.6);
      const chaos = 0.6 + sp * 0.9 + burst * 6;
      const bands: number[][] = [[], [], [], []];
      for (const p of P) {
        let x = 0, y = 0, z = 0, bin = 0;
        if (p.kind === 0) {
          [x, y, z] = ringAt(p.a + ang * p.w, p.k, t);
          bin = z < 0 ? 0 : 3;
        } else if (p.kind === 1) {
          const v = (((p.v + flow * p.vs) % 1) + 1) % 1;
          [x, y] = stemAt(v, p.xo, t);
          p.fade = Math.min(1, v / 0.08, (1 - v) / 0.08);
          bin = 1;
        } else {
          if (t > p.next) { p.tk = rnd() < 0.6 ? 0 : 1; p.tp = rnd(); p.next = t + (2 + rnd() * 4) / (1 + sp * 0.8); }
          let tx: number, ty: number;
          if (p.tk === 0) [tx, ty] = ringAt(p.tp * TAU + ang * 0.7, 1, t);
          else [tx, ty] = stemAt(p.tp, 0, t);
          tx += Math.cos(t * p.os + p.ph) * p.orb;
          ty += Math.sin(t * p.os + p.ph) * p.orb * p.sq;
          if (!p.x) { p.x = tx; p.y = ty; }
          const f = Math.min(1, dt * 1.4);
          p.x += (tx - p.x) * f;
          p.y += (ty - p.y) * f;
          x = p.x; y = p.y; bin = 2;
        }
        x += Math.sin(t * 1.7 + p.ph) * 0.35 * chaos;
        y += Math.cos(t * 1.3 + p.ph * 1.7) * 0.35 * chaos;
        const u = clamp((form - p.dl) / (1 - p.dl)), e = 1 - Math.pow(1 - u, 3), s = 1 - e + burst * 0.18;
        x += p.sx * g.rx * s;
        y += p.sy * g.rx * 0.7 * s;
        bands[bin].push(x, y, p.r * (bin === 3 ? 1 + 0.35 * z : bin === 0 ? 0.75 : 1) * (p.fade ?? 1));
      }
      ctx.fillStyle = MINT;
      const AL = [0.38, 0.9, 0.5, 1];
      for (let b = 0; b < 4; b++) {
        const B = bands[b];
        ctx.globalAlpha = AL[b] * (0.4 + 0.6 * form);
        ctx.beginPath();
        for (let i = 0; i < B.length; i += 3) {
          const r = B[i + 2];
          if (r < 0.05) continue;
          ctx.moveTo(B[i] + r, B[i + 1]);
          ctx.arc(B[i], B[i + 1], r, 0, TAU);
        }
        ctx.fill();
      }
      ctx.fillStyle = "#f2fff9";
      ctx.globalAlpha = 0.9 * form;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const [x, y, z] = ringAt(ang * 1.3 + (i * TAU) / 6, 1, t);
        if (z > 0.2) { ctx.moveTo(x + 0.8, y); ctx.arc(x, y, 0.8, 0, TAU); }
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { form = 1; draw(3, 0.016); return; }
    let raf = 0, last = performance.now(), visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(cv);
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (visible && !document.hidden) draw(now / 1000, dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
    // the figure is built once per size; state changes go through api below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  useEffect(() => {
    const a = api.current;
    if (!a) return;
    a.spin = SPIN[state];
    if (state === "thinking") a.pulse();
    if (state === "forming") a.reform();
  }, [state]);

  return <canvas ref={ref} style={{ width: size, height: size }} className={className} role="img" aria-label={`fundi · ${state}`} />;
}
