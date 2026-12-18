"use client";
import { useEffect, useRef } from "react";

/**
 * Seal unlock in dots (Figma 02.05a "you joined"): the app holds still, then the seal
 * builds from cobalt + mint dots in 1.6 s and the Φ settles last. After that it breathes.
 * tone "light" for the white layer, "dark" for the badge pop-up on night.
 */
export function SealBuild({ size = 300, tone = "light", onDone }: { size?: number; tone?: "light" | "dark"; onDone?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = size * dpr;
    c.height = size * dpr;
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    const cx = size / 2;
    const R = size * 0.44;
    const cobalt = "#2433ff";
    const mint = tone === "dark" ? "#4be3a1" : "#3fd894";

    type Dot = { x0: number; y0: number; a: number; r: number; ry: number; dy: number; ring: 0 | 1 | 2 | 3; s: number; o: number; delay: number; color: string; spin: number };
    const dots: Dot[] = [];
    const scatter = () => {
      const a = Math.random() * Math.PI * 2;
      const d = size * (0.55 + Math.random() * 0.6);
      return { x0: cx + Math.cos(a) * d, y0: cx + Math.sin(a) * d };
    };
    // 0 outer cobalt ring · 1 inner mint ring · 2 Φ orbit · 3 Φ stem
    for (let i = 0; i < 460; i++) dots.push({ ...scatter(), a: Math.random() * 6.283, r: R * (0.95 + Math.random() * 0.08), ry: 1, dy: 0, ring: 0, s: 1.3 + Math.random() * 1.5, o: 0.5 + Math.random() * 0.5, delay: Math.random() * 0.35, color: cobalt, spin: 0.0009 });
    for (let i = 0; i < 300; i++) dots.push({ ...scatter(), a: Math.random() * 6.283, r: R * (0.8 + Math.random() * 0.03), ry: 1, dy: 0, ring: 1, s: 1 + Math.random() * 0.8, o: 0.45 + Math.random() * 0.5, delay: 0.1 + Math.random() * 0.35, color: mint, spin: -0.0014 });
    for (let i = 0; i < 170; i++) dots.push({ ...scatter(), a: Math.random() * 6.283, r: R * 0.36, ry: 0.22, dy: (Math.random() - 0.5) * 2, ring: 2, s: 1.4 + Math.random() * 1.2, o: 0.75 + Math.random() * 0.25, delay: 0.55 + Math.random() * 0.25, color: cobalt, spin: 0.004 });
    for (let i = 0; i < 70; i++) dots.push({ ...scatter(), a: 0, r: 0, ry: 0, dy: (i / 69 - 0.5) * R * 1.0, ring: 3, s: 1.5 + Math.random(), o: 0.85, delay: 0.65 + Math.random() * 0.2, color: cobalt, spin: 0 });

    const target = (d: Dot) => {
      if (d.ring === 3) return { x: cx + (Math.random() - 0.5) * 0.6, y: cx + d.dy };
      return { x: cx + Math.cos(d.a) * d.r, y: cx + Math.sin(d.a) * d.r * d.ry + d.dy };
    };
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const DUR = 0.75; // per dot; last delays end at ~0.85 s → whole build ≈ 1.6 s
    const t0 = performance.now();
    let raf = 0;
    let finished = false;

    const frame = (now: number) => {
      const t = reduce ? 10 : (now - t0) / 1000;
      g.clearRect(0, 0, size, size);
      for (const d of dots) {
        if (t > 1.6 && d.ring !== 3) d.a += d.spin;
        const k = ease(Math.min(1, Math.max(0, (t - d.delay) / DUR)));
        const p = target(d);
        const x = d.x0 + (p.x - d.x0) * k;
        const y = d.y0 + (p.y - d.y0) * k;
        g.globalAlpha = d.o * (0.15 + 0.85 * k) * (d.ring === 2 ? 0.6 + 0.4 * Math.sin(d.a) : 1);
        g.fillStyle = d.color;
        g.beginPath();
        g.arc(x, y, d.s / 2, 0, 6.283);
        g.fill();
      }
      if (!finished && t >= 1.6) {
        finished = true;
        done.current?.();
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [size, tone]);

  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden />;
}
