#!/usr/bin/env python3
"""Draws the iOS icon and splash: the dotted Φ of the app (src/components/ui/phi.tsx). Needs Pillow."""
import math, random
from PIL import Image, ImageDraw

COBALT, WHITE = (36, 51, 255), (255, 255, 255)
ASSETS = "ios/App/App/Assets.xcassets"

def phi(size, scale, fg, bg, dot, n, weight=1.0):
    ss = 2
    s = size * ss
    im = Image.new("RGB", (s, s), bg)
    d = ImageDraw.Draw(im)
    rnd = random.Random(7)
    k = s * scale
    def put(x, y, r, a):
        c = tuple(round(b + (f - b) * a) for f, b in zip(fg, bg))
        d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    pts = []
    for _ in range(n):  # ring: denser on the middle line, fading out to the sides
        t = rnd.uniform(0, 2 * math.pi)
        w = rnd.gauss(0, 0.035 * weight)
        pts.append((math.cos(t) * (0.42 + w), math.sin(t) * (0.15 + w * 0.6), math.exp(-(w / (0.04 * weight)) ** 2)))
    for _ in range(n // 2):  # stem
        w = rnd.gauss(0, 0.013 * weight)
        pts.append((w, rnd.uniform(-0.46, 0.46), math.exp(-(w / (0.016 * weight)) ** 2)))
    for x, y, near in pts:
        put(s / 2 + x * k, s / 2 + y * k, dot * ss * (0.55 + 0.45 * near), 0.45 + 0.55 * near)
    return im.resize((size, size), Image.LANCZOS)

phi(1024, 0.78, WHITE, COBALT, 5.2, 5200, 1.7).save(f"{ASSETS}/AppIcon.appiconset/AppIcon-512@2x.png")
splash = phi(2732, 0.17, COBALT, WHITE, 2.6, 1500)
for name in ("", "-1", "-2"):
    splash.save(f"{ASSETS}/Splash.imageset/splash-2732x2732{name}.png")
