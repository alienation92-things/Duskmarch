"""Hand-composed 80x104 pixel art for the later classes, matching the style of the three base heroes:
front facing, dark layered cloth and plate, metal filigree edges, tattered hems, glowing gems."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

W, H, C = 80, 104, 44          # C = body centre line (weapon sits to the left)
rgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)
def ramp(base, hi): b, h = rgb(base), rgb(hi); return [b * .45, b * .75, b, (b + h) / 2, h]
GOLD = ramp('#8a6a2a', '#f0d27a'); SILVER = ramp('#7c8496', '#eef2ff'); BRONZE = ramp('#6e4a26', '#d6a060')
WOOD = ramp('#5a3a20', '#a8794a'); BONE = ramp('#9a9078', '#f4ecd4'); DARK = ramp('#1a1424', '#3a3050')

class Art:
    def __init__(s, seed):
        s.a = np.zeros((H, W, 4)); s.rng = np.random.default_rng(seed)
    def mask(s, pts=None, ell=None, line=None, width=1):
        m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
        if pts: d.polygon(pts, fill=255)
        if ell: d.ellipse(ell, fill=255)
        if line: d.line(line, fill=255, width=width, joint='curve')
        return np.array(m) > 0
    def paint(s, m, col, trim=None, folds=0.0):
        ys, xs = np.nonzero(m)
        if not len(ys): return
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        u = (xs - x0) / max(1, x1 - x0); v = (ys - y0) / max(1, y1 - y0)
        light = 3.4 - np.abs(u - .36) * 3.2 - v * 1.4 + s.rng.uniform(-.35, .35, len(ys))
        if folds: light += np.sin(xs * 1.7 + np.sin(ys * .23) * 2.2) * folds
        idx = np.clip(np.round(light), 0, 4).astype(int)
        s.a[ys, xs, :3] = np.array(col)[idx]; s.a[ys, xs, 3] = 255
        if trim:
            p = np.pad(m, 1)
            edge = m & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
            ey, ex = np.nonzero(edge)
            k = np.where((ey - y0) / max(1, y1 - y0) < .55, 3, 2) - (s.rng.random(len(ey)) < .3)
            s.a[ey, ex, :3] = np.array(trim)[k]
    def poly(s, pts, col, trim=None, folds=0): s.paint(s.mask(pts=pts), col, trim, folds)
    def pair(s, pts, col, trim=None, folds=0, c=C):
        """pts are offsets (dx, y) for one side; drawn mirrored about the centre."""
        for side in (-1, 1): s.poly([(c + side * x, y) for x, y in pts], col, trim, folds)
    def line(s, pts, col, width=1, trim=None): s.paint(s.mask(line=pts, width=width), col, trim)
    def oval(s, box, col, trim=None): s.paint(s.mask(ell=box), col, trim)
    def px(s, x, y, color, a=255):
        if 0 <= x < W and 0 <= y < H: s.a[y, x] = (*rgb(color), a)
    def gem(s, x, y, r, color, spark=0):
        c = rgb(color)
        s.poly([(x, y - r - 1), (x + r, y), (x, y + r + 1), (x - r, y)], [c * .35, c * .55, c * .8, c, c], [c * .25] * 5)
        inner = s.mask(pts=[(x, y - r + 1), (x + r - 2, y), (x, y + r - 1), (x - r + 2, y)])
        s.a[inner, :3] = np.minimum(c * 1.25 + 40, 255)
        s.px(x, y - 1, '#ffffff'); s.px(x - 1, y - 1, '#ffffff')
        for _ in range(spark):
            a, d = s.rng.uniform(0, 6.28), s.rng.uniform(r + 3, r + 8)
            s.px(int(x + np.cos(a) * d), int(y + np.sin(a) * d), color)
    def tatters(s, col, trim, top, halfw, n=7, low=103, c=C):
        s.poly([(c - halfw * .55, top), (c + halfw * .55, top), (c + halfw * .8, top + 16), (c - halfw * .8, top + 16)], col, None, .9)
        order = sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2))
        for i in order:
            k = i / (n - 1) * 2 - 1
            tip = (c + k * halfw * 1.12 + s.rng.uniform(-2, 2), low - abs(k) * 10 - s.rng.uniform(0, 5))
            root = c + k * halfw * .55; w = halfw / n * 1.7
            s.poly([(root - w, top + 6), (root + w, top + 6), (c + k * halfw * .9 + w * .7, (top + tip[1]) / 2 + 6), tip,
                    (c + k * halfw * .85 - w * .7, (top + tip[1]) / 2 + 4)], col, trim if i % 2 == 0 else None, .8)
    def arms(s, col, trim, y=40, out=21):
        s.pair([(8, y), (15, y - 2), (out, y + 16), (out + 2, y + 27), (out - 5, y + 25), (10, y + 12)], col, trim, .7)
        s.pair([(out - 5, y + 25), (out + 1, y + 26), (out, y + 31), (out - 4, y + 30)], DARK, trim)
    def save(s, name):
        out = Path(__file__).parent / 'custom' / f'{name}.png'
        Image.fromarray(np.clip(s.a, 0, 255).astype(np.uint8), 'RGBA').save(out)

def paladin():
    g = Art(1); cloth = ramp('#2a3a78', '#6f8ae0'); plate = ramp('#8a8272', '#f6ecd0')
    g.pair([(8, 30), (22, 44), (27, 84), (19, 76), (17, 92), (9, 70)], cloth, GOLD, .9)
    g.tatters(plate, GOLD, 60, 17)
    g.poly([(C - 5, 58), (C + 5, 58), (C + 7, 88), (C, 100), (C - 7, 88)], cloth, GOLD, .5)
    g.arms(plate, GOLD)
    g.poly([(C - 12, 34), (C + 12, 34), (C + 9, 52), (C + 6, 62), (C - 6, 62), (C - 9, 52)], plate, GOLD)
    g.poly([(C - 8, 57), (C + 8, 57), (C + 7, 63), (C - 7, 63)], BRONZE, GOLD)
    g.pair([(6, 30), (17, 27), (24, 33), (20, 35), (23, 42), (13, 43), (7, 39)], plate, GOLD)
    g.pair([(14, 31), (23, 20), (20, 31)], GOLD)
    g.gem(C, 45, 5, '#ffd24a'); g.gem(C, 60, 2, '#7fd8ff')
    g.poly([(C - 8, 16), (C, 9), (C + 8, 16), (C + 7, 31), (C, 36), (C - 7, 31)], plate, GOLD)
    g.poly([(C - 5, 21), (C + 5, 21), (C + 3, 24), (C + 1, 24), (C + 1, 31), (C - 1, 31), (C - 1, 24), (C - 3, 24)], DARK)
    g.px(C - 3, 22, '#ffe9a0'); g.px(C + 3, 22, '#ffe9a0')
    g.pair([(6, 16), (13, 8), (18, 1), (16, 12), (20, 11), (14, 18), (17, 19), (8, 23)], GOLD, GOLD)
    g.poly([(C - 2, 2), (C + 2, 2), (C + 3, 12), (C, 16), (C - 3, 12)], GOLD, GOLD)
    # warhammer
    g.line([(15, 30), (20, 96)], WOOD, 3, GOLD)
    g.poly([(5, 16), (24, 14), (25, 28), (6, 30)], plate, GOLD); g.poly([(2, 19), (5, 18), (6, 28), (3, 27)], GOLD, GOLD)
    g.poly([(13, 7), (17, 14), (11, 15)], GOLD, GOLD); g.gem(15, 22, 4, '#ffd24a', 12)
    g.save('paladin')

def hunter():
    g = Art(2); green = ramp('#2c5a30', '#7fc060'); leather = ramp('#5a4026', '#b48a52')
    g.pair([(7, 30), (19, 40), (26, 82), (18, 74), (16, 93), (8, 68)], ramp('#1e3a28', '#4f8a4a'), BRONZE, .9)
    for i, x in enumerate((60, 65, 69)):   # quiver
        g.line([(x - 6, 40), (x, 14 + i * 3)], WOOD, 2); g.poly([(x, 10 + i * 3), (x + 3, 17 + i * 3), (x, 20 + i * 3), (x - 3, 16 + i * 3)], ramp('#a02a24', '#f07060'), GOLD)
    g.tatters(green, BRONZE, 60, 15)
    g.arms(green, BRONZE)
    g.poly([(C - 11, 34), (C + 11, 34), (C + 8, 50), (C + 6, 63), (C - 6, 63), (C - 8, 50)], leather, BRONZE)
    g.line([(C - 10, 36), (C + 7, 60)], DARK, 3, BRONZE); g.line([(C - 2, 40), (C - 2, 56)], green, 1)
    g.poly([(C - 8, 58), (C + 8, 58), (C + 7, 63), (C - 7, 63)], DARK, GOLD); g.gem(C, 61, 2, '#ffb43a')
    g.pair([(6, 32), (16, 30), (23, 38), (17, 38), (19, 46), (10, 42)], green, BRONZE, .6)
    g.poly([(C, 6), (C + 10, 17), (C + 12, 32), (C + 5, 40), (C, 36), (C - 5, 40), (C - 12, 32), (C - 10, 17)], green, BRONZE, .6)
    g.poly([(C - 6, 20), (C, 16), (C + 6, 20), (C + 5, 31), (C, 34), (C - 5, 31)], DARK)
    for x in (-3, 2): g.px(C + x, 24, '#ffd060'); g.px(C + x + 1, 24, '#fff0b0')
    g.line([(C + 8, 16), (C + 19, 4), (C + 24, 3)], ramp('#b04a2a', '#ffb070'), 3)
    g.gem(C, 40, 3, '#7fe05a')
    # longbow
    g.line([(20, 10), (10, 22), (7, 38), (12, 50), (7, 62), (10, 78), (20, 92)], WOOD, 3, GOLD)
    g.line([(20, 10), (20, 92)], BONE, 1)
    g.pair([(0, 8), (4, 13), (1, 15)], GOLD, GOLD, c=20); g.gem(12, 50, 3, '#7fe05a', 7)
    g.save('hunter')

def rogue():
    g = Art(3); cloth = ramp('#2e2a48', '#6a639a'); red = ramp('#6a1a30', '#c0485a'); c = 40
    g.pair([(6, 30), (18, 42), (23, 80), (16, 72), (13, 90), (7, 66)], ramp('#1c1830', '#453c6c'), SILVER, .9, c=c)
    g.tatters(cloth, SILVER, 60, 13, n=6, c=c)
    g.poly([(c - 3, 60), (c + 5, 60), (c + 8, 82), (c + 3, 92), (c, 78)], red, SILVER, .7)
    g.pair([(8, 40), (14, 39), (20, 54), (24, 64), (18, 66), (9, 51)], cloth, SILVER, .6, c=c)
    g.poly([(c - 10, 35), (c + 10, 35), (c + 6, 50), (c + 5, 62), (c - 5, 62), (c - 6, 50)], cloth, SILVER)
    for a, b in (((-9, 37), (6, 57)), ((9, 37), (-6, 57))): g.line([(c + a[0], a[1]), (c + b[0], b[1])], DARK, 2, SILVER)
    g.poly([(c - 8, 58), (c + 8, 58), (c + 7, 63), (c - 7, 63)], red, GOLD); g.gem(c, 47, 3, '#b060ff')
    g.pair([(5, 32), (15, 28), (24, 30), (18, 34), (21, 41), (11, 40)], DARK, SILVER, c=c)
    g.poly([(c + 1, 5), (c + 9, 16), (c + 12, 33), (c + 6, 39), (c, 35), (c - 6, 39), (c - 12, 33), (c - 9, 16)], cloth, SILVER, .6)
    g.poly([(c - 7, 18), (c, 15), (c + 7, 18), (c + 5, 27), (c - 5, 27)], DARK)
    g.poly([(c - 7, 26), (c + 7, 26), (c + 4, 35), (c, 38), (c - 4, 35)], red, SILVER)
    for x in (-4, 3): g.px(c + x, 22, '#d89aff'); g.px(c + x + 1, 22, '#ffffff')
    for side in (-1, 1):   # twin daggers
        X = lambda d: c + side * d
        g.line([(X(20), 60), (X(23), 68)], WOOD, 3, GOLD)
        g.line([(X(18), 69), (X(27), 65)], GOLD, 2)
        g.poly([(X(21), 69), (X(25), 67), (X(33), 78), (X(35), 94), (X(28), 84)], SILVER, SILVER)
        g.gem(X(22), 68, 2, '#b060ff', 4)
    g.save('rogue')

def priest():
    g = Art(4); white = ramp('#9a96a8', '#fffaf0'); violet = ramp('#4a3a72', '#9c88d8')
    for a in np.linspace(0, 6.28, 90):  # halo
        for r in (15, 16):
            g.px(int(C + np.cos(a) * r), int(19 + np.sin(a) * r), '#e8c660' if r == 15 else '#9a7a30')
    for a in np.linspace(0, 6.28, 9)[:-1]:
        g.line([(C + np.cos(a) * 17, 19 + np.sin(a) * 17), (C + np.cos(a) * 20, 19 + np.sin(a) * 20)], GOLD, 1)
    g.pair([(8, 34), (20, 48), (24, 86), (17, 80), (15, 95), (9, 70)], violet, GOLD, .9)
    g.tatters(white, GOLD, 60, 17)
    g.pair([(2, 58), (6, 58), (9, 90), (6, 97), (3, 90)], violet, GOLD, .4)
    g.arms(white, GOLD)
    g.poly([(C - 11, 34), (C + 11, 34), (C + 7, 50), (C + 6, 62), (C - 6, 62), (C - 7, 50)], white, GOLD, .5)
    g.pair([(3, 33), (8, 33), (3, 62), (1, 62)], GOLD, GOLD)
    g.poly([(C - 8, 58), (C + 8, 58), (C + 7, 63), (C - 7, 63)], violet, GOLD)
    g.pair([(6, 32), (18, 31), (23, 40), (16, 39), (13, 45), (8, 40)], white, GOLD)
    g.gem(C, 43, 4, '#8fe8ff')
    g.oval([C - 7, 20, C + 7, 35], ramp('#b07a5a', '#f6cfae'))
    for x in (-4, 2): g.px(C + x, 26, '#2a6a9a'); g.px(C + x + 1, 26, '#bff4ff')
    g.pair([(5, 20), (9, 22), (10, 36), (6, 31)], white, GOLD, .5)
    g.poly([(C, 2), (C + 7, 11), (C + 9, 21), (C, 18), (C - 9, 21), (C - 7, 11)], white, GOLD)
    g.line([(C, 5), (C, 17)], GOLD, 2); g.line([(C - 4, 11), (C + 4, 11)], GOLD, 2); g.gem(C, 11, 2, '#ffd24a')
    g.line([(16, 24), (19, 98)], BRONZE, 3, GOLD)
    for a in np.linspace(0, 6.28, 9)[:-1]:
        g.poly([(15 + np.cos(a - .25) * 7, 15 + np.sin(a - .25) * 7), (15 + np.cos(a) * 14, 15 + np.sin(a) * 14), (15 + np.cos(a + .25) * 7, 15 + np.sin(a + .25) * 7)], GOLD, GOLD)
    g.oval([7, 7, 23, 23], GOLD, GOLD); g.gem(15, 15, 5, '#fff0a0', 12)
    g.save('priest')

def shaman():
    g = Art(5); teal = ramp('#17505c', '#3fb0c0'); fur = ramp('#4a3624', '#a8845a')
    g.pair([(8, 34), (20, 44), (25, 82), (18, 76), (15, 92), (9, 70)], ramp('#123038', '#2a6a74'), BRONZE, .9)
    g.tatters(teal, BRONZE, 60, 16)
    g.poly([(C - 5, 60), (C + 5, 60), (C + 6, 84), (C, 94), (C - 6, 84)], fur, BONE, .6)
    for i, y in enumerate((66, 74, 82)): g.gem(C, y, 2, '#5ff0ff')
    g.arms(teal, BRONZE)
    g.poly([(C - 11, 34), (C + 11, 34), (C + 8, 50), (C + 6, 62), (C - 6, 62), (C - 8, 50)], teal, BRONZE)
    g.poly([(C - 8, 57), (C + 8, 57), (C + 7, 63), (C - 7, 63)], fur, BONE)
    for x in range(-9, 10, 3): g.poly([(C + x - 1, 40 + abs(x) // 3), (C + x + 1, 40 + abs(x) // 3), (C + x, 46 + abs(x) // 3)], BONE)
    g.pair([(5, 31), (17, 26), (25, 34), (22, 36), (26, 44), (19, 41), (17, 48), (12, 41), (7, 43)], fur, BONE, .9)
    g.poly([(C - 9, 15), (C, 10), (C + 9, 15), (C + 10, 27), (C + 6, 30), (C - 6, 30), (C - 10, 27)], fur, BONE, .7)
    g.poly([(C - 6, 22), (C + 6, 22), (C + 5, 33), (C, 38), (C - 5, 33)], DARK)
    for x in (-4, 2): g.px(C + x, 25, '#7ff6ff'); g.px(C + x + 1, 25, '#ffffff')
    g.poly([(C - 6, 29), (C, 32), (C + 6, 29), (C + 3, 40), (C, 44), (C - 3, 40)], BONE, None, .8)
    g.pair([(7, 17), (16, 13), (21, 2), (23, 14), (18, 22), (9, 22)], BONE, BONE)
    g.gem(C, 16, 3, '#5ff0ff')
    g.line([(17, 26), (19, 98)], WOOD, 4, BRONZE)
    g.poly([(8, 26), (26, 26), (23, 32), (11, 32)], WOOD, BONE)
    g.pair([(5, 26), (12, 14), (9, 4), (5, 12)], BONE, BONE, c=17)
    g.gem(17, 15, 6, '#38d8ff', 16)
    for bolt in ([(4, 6), (9, 10), (7, 12), (11, 14)], [(30, 4), (25, 9), (28, 11), (23, 14)]):
        for (ax, ay), (bx, by) in zip(bolt, bolt[1:]):
            for t in np.linspace(0, 1, 7): g.px(int(ax + (bx - ax) * t), int(ay + (by - ay) * t), '#bff8ff')
    g.save('shaman')

def druid():
    g = Art(6); hide = ramp('#5a3a1e', '#b07a3a'); leaf = ramp('#2a561e', '#82c850')
    g.pair([(8, 34), (20, 42), (27, 80), (18, 74), (16, 92), (9, 68)], ramp('#223c18', '#4f8030'), BRONZE, .9)
    g.tatters(hide, BRONZE, 60, 16)
    for dx, y, l in ((-9, 62, 14), (-3, 66, 18), (4, 64, 16), (10, 61, 12)):
        g.poly([(C + dx, y), (C + dx + 4, y + l // 2), (C + dx, y + l), (C + dx - 4, y + l // 2)], leaf, BRONZE)
    g.arms(hide, BRONZE)
    g.poly([(C - 11, 34), (C + 11, 34), (C + 8, 50), (C + 6, 62), (C - 6, 62), (C - 8, 50)], hide, BRONZE, .6)
    g.line([(C - 7, 40), (C, 55), (C + 7, 40)], leaf, 2); g.gem(C, 47, 4, '#7fe05a')
    g.poly([(C - 8, 57), (C + 8, 57), (C + 7, 63), (C - 7, 63)], leaf, GOLD)
    for side in (-1, 1):
        for dx, y in ((10, 34), (16, 33), (21, 37), (13, 39), (18, 42)):
            x = C + side * dx; g.poly([(x - side * 3, y - 5), (x + side * 6, y), (x, y + 7), (x - side * 5, y + 1)], leaf, BRONZE)
    g.poly([(C - 8, 17), (C, 13), (C + 8, 17), (C + 9, 30), (C + 4, 34), (C - 4, 34), (C - 9, 30)], hide, BRONZE, .6)
    g.poly([(C - 6, 21), (C + 6, 21), (C + 4, 31), (C, 33), (C - 4, 31)], DARK)
    for x in (-4, 2): g.px(C + x, 24, '#c8ff70'); g.px(C + x + 1, 24, '#ffffff')
    g.poly([(C - 6, 29), (C, 32), (C + 6, 29), (C + 7, 40), (C + 3, 38), (C, 48), (C - 3, 38), (C - 7, 40)], leaf, None, .8)
    for side in (-1, 1):
        X = lambda d: C + side * d
        g.line([(X(5), 17), (X(11), 10), (X(13), 2)], BONE, 3); g.line([(X(11), 10), (X(20), 9), (X(25), 2)], BONE, 2); g.line([(X(18), 9), (X(22), 15)], BONE, 2)
    g.gem(C, 17, 2, '#7fe05a')
    g.line([(15, 22), (18, 40), (15, 58), (20, 78), (18, 99)], WOOD, 4, BRONZE)
    g.line([(16, 24), (7, 17), (8, 8), (15, 6)], WOOD, 3); g.line([(16, 24), (25, 17), (23, 8), (17, 7)], WOOD, 3)
    g.gem(16, 15, 5, '#6fe04a', 14)
    for x, y in ((7, 24), (24, 27), (12, 46), (22, 64)): g.poly([(x, y - 3), (x + 4, y), (x, y + 3), (x - 3, y)], leaf)
    g.save('druid')

def wolf():
    g = Art(7); fur = ramp('#33325a', '#8c90d0'); c = 40
    g.pair([(8, 70), (22, 60), (26, 78), (20, 76), (22, 90), (12, 84)], ramp('#221e40', '#524c90'), SILVER, .9, c=c)
    g.tatters(fur, None, 68, 13, n=6, c=c)
    g.pair([(5, 82), (12, 82), (13, 103), (6, 103)], fur, SILVER, c=c)
    g.poly([(c - 13, 66), (c, 60), (c + 13, 66), (c + 8, 84), (c, 90), (c - 8, 84)], fur, SILVER, .7)
    g.pair([(4, 58), (15, 44), (14, 64), (9, 66)], fur, SILVER, c=c)
    g.poly([(c - 11, 58), (c, 54), (c + 11, 58), (c + 9, 70), (c + 4, 76), (c, 82), (c - 4, 76), (c - 9, 70)], fur, SILVER)
    g.poly([(c - 4, 70), (c + 4, 70), (c + 3, 79), (c, 82), (c - 3, 79)], DARK)
    for x in (-6, 4): g.px(c + x, 65, '#8ff0ff'); g.px(c + x + 1, 65, '#ffffff'); g.px(c + x + 1, 66, '#8ff0ff')
    g.gem(c, 59, 2, '#7fd8ff', 3)
    g.save('wolf')

def totem(name='totem', gem='#ff9a2a', wing=('#17505c', '#3fb0c0'), seed=8):
    g = Art(seed); c = 40
    g.poly([(c - 13, 94), (c + 13, 94), (c + 16, 103), (c - 16, 103)], DARK, BRONZE)
    g.poly([(c - 9, 56), (c + 9, 56), (c + 10, 95), (c - 10, 95)], WOOD, BRONZE, .8)
    g.pair([(8, 64), (26, 54), (22, 63), (25, 70), (9, 74)], ramp(*wing), BONE, c=c)
    for y in (64, 82):
        for x in (-4, 2): g.gem(c + x + 1, y, 2, gem)
        g.line([(c - 5, y + 7), (c + 5, y + 7)], BONE, 2)
    g.pair([(3, 58), (11, 46), (10, 34), (15, 46), (11, 58)], BONE, BONE, c=c)
    g.gem(c, 47, 7, gem, 14)
    g.save(name)

def treant():
    g = Art(9); bark = ramp('#46301c', '#987048'); leaf = ramp('#245020', '#72bc48'); c = 40
    g.tatters(bark, None, 70, 17, n=6, c=c)
    g.pair([(8, 58), (24, 66), (30, 88), (24, 84), (22, 96), (18, 76), (8, 70)], bark, BRONZE, .8, c=c)
    g.poly([(c - 11, 48), (c + 11, 48), (c + 8, 80), (c - 8, 80)], bark, BRONZE, 1)
    for dx, y, r in ((-17, 44, 10), (17, 43, 10), (-8, 34, 11), (9, 33, 11), (0, 28, 12), (0, 43, 10)):
        g.oval([c + dx - r, y - r, c + dx + r, y + r], leaf, None)
        for _ in range(9):
            x, yy = int(c + dx + g.rng.uniform(-r, r)), int(y + g.rng.uniform(-r, r))
            g.poly([(x, yy - 3), (x + 3, yy), (x, yy + 3), (x - 3, yy)], leaf)
    for x in (-5, 4): g.gem(c + x, 57, 2, '#c8ff6a')
    g.gem(c, 68, 3, '#7fe05a', 5)
    g.save('treant')

def bear():
    g = Art(10); fur = ramp('#4a2e1c', '#a87444'); c = 40
    g.pair([(8, 74), (19, 78), (20, 101), (7, 103)], fur, BRONZE, .8, c=c)
    g.poly([(c - 22, 50), (c - 10, 40), (c + 10, 40), (c + 22, 50), (c + 19, 82), (c + 8, 92), (c - 8, 92), (c - 19, 82)], fur, BRONZE, .9)
    g.pair([(15, 48), (29, 60), (31, 88), (26, 97), (18, 94), (17, 70)], fur, BRONZE, .8, c=c)
    for side in (-1, 1):
        for d in (20, 24, 28): g.poly([(c + side * d - 1, 95), (c + side * d + 1, 95), (c + side * d, 102)], BONE)
        g.oval([c + side * 12 - 6, 25, c + side * 12 + 6, 37], fur, BRONZE); g.oval([c + side * 12 - 3, 28, c + side * 12 + 3, 34], DARK)
    g.oval([c - 14, 29, c + 14, 58], fur, BRONZE)
    g.oval([c - 7, 43, c + 7, 58], ramp('#7a5a3c', '#e0bc8c')); g.poly([(c - 3, 46), (c + 3, 46), (c, 50)], DARK)
    for x in (-7, 5): g.px(c + x, 40, '#c8ff70'); g.px(c + x + 1, 40, '#ffffff')
    g.line([(c - 5, 54), (c, 52), (c + 5, 54)], DARK, 1)
    g.pair([(11, 58), (22, 52), (19, 66)], ramp('#2a561e', '#82c850'), BRONZE, c=c); g.gem(c, 66, 4, '#7fe05a', 5)
    g.save('bear')

def cat():
    g = Art(11); fur = ramp('#5a3c16', '#e0a844'); c = 40
    g.line([(c + 10, 76), (c + 28, 68), (c + 31, 50), (c + 24, 44)], fur, 5, BRONZE)
    g.pair([(5, 82), (13, 80), (14, 101), (5, 103)], fur, BRONZE, c=c)
    g.poly([(c - 13, 62), (c, 56), (c + 13, 62), (c + 10, 84), (c, 90), (c - 10, 84)], fur, BRONZE, .6)
    g.pair([(8, 66), (19, 76), (18, 100), (11, 100), (10, 84)], fur, BRONZE, .5, c=c)
    g.pair([(5, 49), (14, 36), (15, 56)], fur, BRONZE, c=c)
    g.poly([(c - 13, 52), (c - 9, 46), (c + 9, 46), (c + 13, 52), (c + 8, 66), (c, 71), (c - 8, 66)], fur, BRONZE)
    g.poly([(c - 5, 60), (c + 5, 60), (c, 69)], BONE); g.poly([(c - 2, 60), (c + 2, 60), (c, 62)], DARK)
    for x in (-7, 5): g.px(c + x, 55, '#c8ff70'); g.px(c + x + 1, 55, '#ffffff'); g.px(c + x + 1, 56, '#c8ff70')
    for x, y in ((-9, 70), (8, 74), (-6, 80), (10, 66), (0, 78), (-14, 88), (13, 90)): g.line([(c + x, y), (c + x + 3, y + 3)], DARK, 2)
    g.gem(c, 50, 2, '#7fe05a', 3)
    g.save('cat')

def stag():
    g = Art(12); fur = ramp('#2c2c66', '#9aa4ea'); c = 40
    g.pair([(6, 76), (12, 76), (13, 103), (8, 103)], fur, SILVER, c=c)
    g.poly([(c - 13, 54), (c, 48), (c + 13, 54), (c + 10, 82), (c, 88), (c - 10, 82)], fur, SILVER, .7)
    g.pair([(3, 70), (20, 82), (18, 103), (13, 103), (13, 86)], fur, SILVER, c=c)
    g.poly([(c - 10, 30), (c, 25), (c + 10, 30), (c + 6, 50), (c + 3, 60), (c - 3, 60), (c - 6, 50)], fur, SILVER)
    g.pair([(8, 32), (21, 30), (12, 40)], fur, SILVER, c=c)
    for side in (-1, 1):
        X = lambda d: c + side * d
        g.line([(X(5), 28), (X(14), 18), (X(16), 4)], BONE, 3); g.line([(X(14), 18), (X(28), 16), (X(34), 4)], BONE, 2); g.line([(X(24), 16), (X(30), 24)], BONE, 2); g.line([(X(16), 10), (X(10), 3)], BONE, 2)
        g.gem(X(34), 4, 2, '#bfe8ff', 3)
    for x in (-5, 3): g.px(c + x, 38, '#bff4ff'); g.px(c + x + 1, 38, '#ffffff')
    g.poly([(c - 3, 54), (c + 3, 54), (c, 59)], DARK)
    g.gem(c, 30, 4, '#8fd8ff', 8); g.gem(c, 68, 4, '#b060ff', 6)
    g.save('stag')

def pet_hound():
    g = Art(41); fur = ramp('#5a1c12', '#e0602a'); c = 40
    g.line([(c + 12, 82), (c + 24, 72), (c + 22, 58)], ramp('#a83008', '#ffc040'), 5)
    g.pair([(5, 82), (13, 80), (14, 102), (6, 103)], fur, BRONZE, c=c)
    g.poly([(c - 14, 66), (c, 60), (c + 14, 66), (c + 10, 88), (c - 10, 88)], fur, BRONZE, .6)
    g.pair([(8, 54), (19, 36), (17, 62)], fur, BRONZE, c=c)
    g.poly([(c - 13, 52), (c, 46), (c + 13, 52), (c + 9, 68), (c, 76), (c - 9, 68)], fur, BRONZE)
    for x in (-6, 4): g.px(c + x, 58, '#ffe060'); g.px(c + x + 1, 58, '#ffffff')
    g.poly([(c - 3, 68), (c + 3, 68), (c, 72)], DARK); g.gem(c, 52, 3, '#ff9a2a', 6); g.gem(c, 80, 3, '#ff9a2a')
    g.save('pet_hound')

def pet_owl():
    g = Art(42); f = ramp('#2c2c60', '#8a94e0'); c = 40
    g.pair([(10, 56), (30, 50), (34, 70), (26, 66), (28, 82), (18, 74), (12, 86)], f, SILVER, .9, c=c)
    g.oval([c - 14, 48, c + 14, 92], f, SILVER)
    g.pair([(5, 52), (15, 38), (14, 58)], f, SILVER, c=c)
    for s in (-1, 1): g.oval([c + s * 7 - 7, 55, c + s * 7 + 7, 69], BONE, GOLD); g.gem(c + s * 7, 62, 3, '#6fd8ff')
    g.poly([(c - 3, 68), (c + 3, 68), (c, 76)], GOLD, GOLD)
    for x, y in ((-6, 80), (5, 82), (0, 86)): g.poly([(c + x - 3, y), (c + x + 3, y), (c + x, y + 5)], BONE)
    g.pair([(3, 91), (8, 91), (9, 98), (4, 97)], GOLD, GOLD, c=c)
    g.save('pet_owl')

def pet_sprite():
    g = Art(43); leaf = ramp('#2a6a3a', '#a0f090'); c = 40
    g.pair([(4, 68), (24, 44), (30, 60), (18, 70), (26, 82), (12, 82)], leaf, GOLD, .9, c=c)
    g.tatters(leaf, GOLD, 70, 9, n=5, low=100, c=c)
    g.poly([(c - 7, 66), (c + 7, 66), (c + 5, 84), (c - 5, 84)], leaf, GOLD)
    g.oval([c - 8, 50, c + 8, 68], ramp('#b07a5a', '#ffe0c0'))
    for x in (-4, 2): g.px(c + x, 59, '#2a8a4a'); g.px(c + x + 1, 59, '#ffffff')
    g.poly([(c - 10, 54), (c, 40), (c + 10, 54), (c, 51)], ramp('#a03a70', '#ffa0d0'), GOLD)
    g.gem(c, 74, 4, '#8dff9a', 12)
    g.save('pet_sprite')

if __name__ == '__main__':
    pet_hound(); pet_owl(); pet_sprite()
    bear(); cat(); stag()
    totem('totemstorm', '#6ad8ff', ('#1e2a66', '#6a80e0'), 13); totem('totemstone', '#e0b060', ('#4a4038', '#a89880'), 14); totem('totemspring', '#6fffd0', ('#14564a', '#48c8a0'), 15)
    for f in (paladin, hunter, rogue, priest, shaman, druid, wolf, totem, treant): f()
