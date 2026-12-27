"""Small drawing vocabulary for the illustrated MyPawStory shorts. Coordinates are in points."""

from pathlib import Path
import random, math
from math import sin, cos, pi, exp, sqrt
from functools import lru_cache

BASE = Path(__file__).resolve().parents[2]
WORK = BASE / "test-results" / "illust"
import skia as sk

tau = 2 * pi


def sat(z):
    return max(0, min(1, z))


def lerp(a, b, t):
    return a + (b - a) * t


def ease(a, b, x):
    t = sat((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def seg(t, *keys):
    for i in range(1, len(keys)):
        a, x = keys[i - 1]
        b, y = keys[i]
        if t < b:
            return lerp(x, y, ease(a, b, t))
    return keys[-1][1]


def hit(t, a, b, c):
    return ease(a, b, t) - ease(b, c, t)


def hold(t, a, b, c, d):
    return ease(a, b, t) - ease(c, d, t)


@lru_cache(None)
def col(c):
    if isinstance(c, int):
        return c
    return int(c, 16) + (0xFF000000 if len(c) == 6 else 0)


def alpha(c, x):
    return (col(c) & 0xFFFFFF) | (int(sat(x) * 255) << 24)


def mix(a, b, t):
    return 0xFF000000 + sum(round(lerp(col(a) >> j & 255, col(b) >> j & 255, t)) << j for j in (0, 8, 16))


@lru_cache(4096)
def ink(c, w=0):
    p = sk.Paint(Color=col(c), AntiAlias=True)
    if w:
        p.setStyle(sk.Paint.kStroke_Style)
        p.setStrokeWidth(w)
        p.setStrokeCap(sk.Paint.kRound_Cap)
        p.setStrokeJoin(sk.Paint.kRound_Join)
    return p


def brush(c):
    return c if type(c) == sk.Paint else ink(c)


def grad(x, y, X, Y, *cs):
    return sk.Paint(Shader=sk.GradientShader.MakeLinear([(x, y), (X, Y)], list(map(col, cs))), AntiAlias=True)


def radial(x, y, r, *cs):
    return sk.Paint(Shader=sk.GradientShader.MakeRadial((x, y), r, list(map(col, cs))), AntiAlias=True)


def apply(c, x=0, y=0, angle=0, s=1, sy=None):
    c.save()
    c.translate(x, y)
    if angle:
        c.rotate(angle)
    if s != 1 or sy != None:
        c.scale(s, sy if sy != None else s)


def oval(c, x, y, rx, ry, color, line=None, w=1.8):
    rc = sk.Rect.MakeXYWH(x - rx, y - ry, 2 * rx, 2 * ry)
    c.drawOval(rc, brush(color))
    if line:
        c.drawOval(rc, ink(line, w))


def dot(c, x, y, r, color):
    if r > 0:
        c.drawCircle(x, y, r, brush(color))


def box(c, x, y, w, h, r, color, line=None, sw=1.6):
    rc = sk.Rect.MakeXYWH(x, y, w, h)
    c.drawRoundRect(rc, r, r, brush(color))
    if line:
        c.drawRoundRect(rc, r, r, ink(line, sw))


def line(c, x, y, X, Y, color, w=2):
    c.drawLine(x, y, X, Y, ink(color, w))


def path(p):
    z = sk.Path()
    z.moveTo(*p[0])
    for k in p[1:]:
        if len(k) == 2:
            z.lineTo(*k)
        elif len(k) == 4:
            z.quadTo(*k)
        elif len(k) == 6:
            z.cubicTo(*k)
    return z


def shape(c, p, color, outline=None, w=2):
    z = path(p)
    z.close()
    c.drawPath(z, brush(color))
    if outline:
        c.drawPath(z, ink(outline, w))


def curve(c, p, color, w=2):
    z = path(p)
    c.drawPath(z, ink(color, w))


def glow(c, x, y, r, color, level=0.68):
    dot(c, x, y, r, radial(x, y, r, alpha(color, level), alpha(color, 0.28 * level), alpha(color, 0)))


def star(c, x, y, r, color, n=5, rot=0, inner=0.5):
    shape(
        c,
        [
            (
                x + r * (inner if i % 2 else 1) * sin(rot + pi * i / n),
                y - r * (inner if i % 2 else 1) * cos(rot + pi * i / n),
            )
            for i in range(n * 2)
        ],
        color,
    )


def heart(c, x, y, r, color):
    apply(c, x, y, 0, r / 20)
    shape(c, [(0, 18), (-40, -8, -11, -29, 0, -12), (11, -29, 40, -8, 0, 18)], color)
    c.restore()


def flower(c, x, y, r, hue="fff6d6", core="ffa628"):
    for j in range(9):
        a = j * tau / 9
        dot(c, x + r * 0.7 * cos(a), y + r * 0.7 * sin(a), r * 0.38, hue)
    dot(c, x, y, r * 0.44, core)
    dot(c, x - r * 0.15, y - r * 0.15, r * 0.154, "ffda6b")


def twinkle(c, x, y, r):
    glow(c, x, y, r * 2.4, "ffc849", 0.33)
    star(c, x, y, r, "fff6b4", 4, 0, 0.25)


def shade(c, x, y, r, m=0.25):
    apply(c, x, y, 0, 1, 0.154)
    dot(c, 0, 0, r, radial(0, 0, r, alpha("40142b", m), alpha("40142b", m * 0.69), alpha("40142b", 0)))
    c.restore()


def img(surf):
    return surf.makeImageSnapshot()


def fill(c, paint):
    c.drawPaint(brush(paint))


def stamp(c, im, x=0, y=0, s=1):
    c.drawImageRect(
        im, sk.Rect.MakeXYWH(x, y, im.width() * s, im.height() * s), sk.SamplingOptions(sk.FilterMode.kLinear)
    )
