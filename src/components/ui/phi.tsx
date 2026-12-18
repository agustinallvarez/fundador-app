"use client";
import { useEffect, useRef } from "react";

/**
 * The Φ signal as a living dot cloud: an orbit ring + a vertical stem.
 * Fine dots, the inner ones turn faster ("galaxy" rule from web v22).
 * color: cobalt for brand, mint for fundi.
 */
export function Phi({ size = 220, color = "#2433ff", dots = 1400, tilt = 0.28, className, thinking = false }: {
  size?: number; color?: string; dots?: number; tilt?: number; className?: string; thinking?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = size * dpr;
    c.height = size * dpr;
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    const R = size * 0.42;
    type D = { a: number; r: number; y: number; s: number; stem: boolean; o: number };
    const pts: D[] = [];
    for (let i = 0; i < dots; i++) {
      const stem = i % 5 === 0;
      pts.push({
        a: Math.random() * Math.PI * 2,
        r: stem ? Math.random() * 3 : R * (0.82 + Math.random() * 0.22),
        y: stem ? (Math.random() * 2 - 1) * size * 0.46 : (Math.random() - 0.5) * 5,
        s: stem ? 0.004 : 0.002 + (1 - Math.random()) * 0.004,
        stem,
        o: 0.35 + Math.random() * 0.65,
      });
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let t = 0;
    const draw = () => {
      t++;
      g.clearRect(0, 0, size, size);
      g.fillStyle = color;
      const pulse = thinking ? 1 + Math.sin(t / 12) * 0.04 : 1;
      for (const p of pts) {
        if (!reduce) p.a += p.s * (p.stem ? 1 : 1.4);
        const x = size / 2 + Math.cos(p.a) * p.r * pulse;
        const y = size / 2 + (p.stem ? p.y + Math.sin(t / 30 + p.a) * 2 : Math.sin(p.a) * p.r * tilt * pulse + p.y);
        g.globalAlpha = p.o * (p.stem ? 1 : 0.55 + 0.45 * Math.sin(p.a));
        g.fillRect(x, y, 1.15, 1.15);
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [size, color, dots, tilt, thinking]);
  return <canvas ref={ref} style={{ width: size, height: size }} className={className} aria-hidden />;
}
