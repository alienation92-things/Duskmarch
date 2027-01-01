"""One sprite per hero class (9 classes x 4 paths), composed from painted parts in the style of paint_heroes.
Run: python3 art/paint_paths.py  (writes art/custom/paths/*.png and patches src/assets.js)"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from paint_heroes import Art, ramp, GOLD, SILVER, BRONZE, WOOD, BONE, DARK, W, H, C, rgb
from pixel import frame, walk, uri

IRON = ramp('#3a3e4a', '#aab4c8'); SKIN = ramp('#b07a5a', '#f6cfae'); BLOOD = ramp('#6a1418', '#e0483a')

def dots(g, pts, color, n=7):
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        for t in np.linspace(0, 1, n): g.px(int(ax + (bx - ax) * t), int(ay + (by - ay) * t), color)
def eyes(g, y, color, dx=4):
    for x in (-dx, dx - 2): g.px(C + x, y, color); g.px(C + x + 1, y, '#ffffff'); g.px(C + x, y + 1, color)

# ---------- things behind the body ----------
def cape(g, col, tr): g.pair([(8, 30), (23, 45), (29, 88), (21, 80), (18, 99), (11, 74)], col, tr, .9)
def wings(g, col, tr, kind):
    if kind == 'feather':
        for k, (x, y) in enumerate(((36, 10), (36, 26), (34, 42), (29, 58))):
            g.pair([(7, 40), (x - 6, y - 2), (x, y), (x - 3, y + 8), (x - 12, y + 16), (9, 50)], col, tr, .5)
    elif kind == 'bat':
        g.pair([(7, 40), (22, 14), (36, 8), (33, 30), (36, 52), (29, 45), (26, 66), (19, 52), (12, 62)], col, tr, .4)
        for s in (-1, 1): dots(g, [(C + s * 8, 40), (C + s * 23, 15), (C + s * 35, 9)], '#e8dfc4', 14)
    elif kind == 'crystal':
        for x, y, l in ((17, 18, 22), (27, 30, 20), (31, 48, 16), (24, 62, 14)):
            g.pair([(9, y + 20), (x - 2, y + 4), (x + 5, y - 6), (x + 3, y + 8)], col, tr)
def halo(g, color, r=16, rays=8, y=19):
    for a in np.linspace(0, 6.28, 110):
        g.px(int(C + np.cos(a) * r), int(y + np.sin(a) * r), color); g.px(int(C + np.cos(a) * (r - 1)), int(y + np.sin(a) * (r - 1)), color)
    for a in np.linspace(0, 6.28, rays + 1)[:-1]:
        dots(g, [(C + np.cos(a) * (r + 1), y + np.sin(a) * (r + 1)), (C + np.cos(a) * (r + 6), y + np.sin(a) * (r + 6))], color)
def banner(g, col):
    g.line([(67, 6), (67, 80)], WOOD, 2); g.poly([(68, 8), (79, 10), (78, 38), (73, 33), (68, 38)], col, GOLD, .8); g.gem(73, 20, 3, '#ffd24a')
def quiver(g, col):
    for i, x in enumerate((61, 66, 70)):
        g.line([(x - 6, 40), (x, 14 + i * 3)], WOOD, 2); g.poly([(x, 10 + i * 3), (x + 3, 17 + i * 3), (x, 20 + i * 3), (x - 3, 16 + i * 3)], col, GOLD)

# ---------- bodies ----------
def plate(g, a, b, tr, wide=0):
    for s in (-1, 1):
        x = lambda d: C + s * d
        g.poly([(x(2), 62), (x(11 + wide), 62), (x(12 + wide), 90), (x(3), 90)], a, tr, .3)
        g.poly([(x(2), 88), (x(13 + wide), 88), (x(15 + wide), 101), (x(2), 101)], IRON, tr)
    g.poly([(C - 5, 58), (C + 5, 58), (C + 6, 80), (C, 88), (C - 6, 80)], b, tr, .7)
    g.arms(a, tr, out=21 + wide)
    g.poly([(C - 12 - wide, 34), (C + 12 + wide, 34), (C + 9 + wide, 52), (C + 6 + wide, 62), (C - 6 - wide, 62), (C - 9 - wide, 52)], a, tr)
    g.poly([(C - 8, 57), (C + 8, 57), (C + 7, 63), (C - 7, 63)], BRONZE, tr)
def leather(g, a, b, tr, wide=0):
    g.tatters(b, tr, 60, 14)
    g.arms(a, tr)
    g.poly([(C - 11, 34), (C + 11, 34), (C + 8, 50), (C + 6, 63), (C - 6, 63), (C - 8, 50)], a, tr, .4)
    g.line([(C - 10, 36), (C + 7, 60)], DARK, 2, tr)
    g.poly([(C - 8, 58), (C + 8, 58), (C + 7, 63), (C - 7, 63)], DARK, tr)
def robe(g, a, b, tr, wide=0):
    g.tatters(a, tr, 60, 19)
    g.poly([(C - 4, 58), (C + 4, 58), (C + 7, 90), (C, 101), (C - 7, 90)], b, tr, .4)
    g.arms(a, tr)
    g.poly([(C - 11, 34), (C + 11, 34), (C + 7, 50), (C + 6, 62), (C - 6, 62), (C - 7, 50)], a, tr, .7)
    g.pair([(3, 33), (8, 33), (3, 61), (1, 61)], b, tr)
    g.poly([(C - 8, 58), (C + 8, 58), (C + 7, 63), (C - 7, 63)], b, tr)

# ---------- shoulders ----------
def shoulders(g, kind, col, tr, glow):
    if kind in ('plate', 'spikes', 'big'):
        e = 5 if kind == 'big' else 0
        g.pair([(6, 30 - e // 2), (17 + e, 26 - e), (24 + e, 34 - e // 2), (22 + e, 43), (13, 43), (7, 39)], col, tr)
        g.pair([(9, 40), (22 + e, 42), (19 + e, 48), (11, 46)], col, tr)
    if kind == 'spikes': g.pair([(13, 29), (24, 14), (21, 30)], tr, tr); g.pair([(20, 33), (31, 25), (24, 38)], tr, tr)
    if kind == 'big':
        for s in (-1, 1): g.gem(C + s * 20, 34, 4, glow)
    if kind == 'fur': g.pair([(5, 31), (17, 26), (25, 34), (22, 36), (26, 44), (19, 41), (17, 48), (12, 41), (7, 43)], col, tr, .9)
    if kind == 'leaves':
        for s in (-1, 1):
            for dx, y in ((9, 33), (15, 31), (21, 35), (13, 39), (19, 42)):
                x = C + s * dx; g.poly([(x - s * 3, y - 5), (x + s * 6, y), (x, y + 7), (x - s * 5, y + 1)], col, tr)
    if kind == 'skull':
        for s in (-1, 1):
            x = C + s * 16; g.oval([x - 6, 29, x + 6, 41], BONE, tr); g.poly([(x - 3, 40), (x + 3, 40), (x, 45)], BONE)
            for d in (-3, 2): g.poly([(x + d - 1, 33), (x + d + 1, 33), (x + d, 36)], DARK); g.px(x + d, 34, glow)
    if kind == 'crystal':
        for s in (-1, 1):
            for dx, h in ((12, 14), (18, 22), (22, 11)):
                x = C + s * dx; g.poly([(x - s * 4, 40), (x - s, 38 - h), (x + s * 5, 27), (x + s * 4, 41)], col, tr)
    if kind == 'flame':
        for s in (-1, 1):
            for dx, h in ((11, 13), (17, 21), (23, 12)):
                x = C + s * dx; g.poly([(x - 4, 39), (x - 3, 30), (x + s * 3, 38 - h), (x + 1, 31), (x + 4, 39)], col, None, .8); g.px(x, 35, glow)
    if kind == 'cloth': g.pair([(6, 32), (18, 31), (23, 40), (16, 39), (13, 45), (8, 40)], col, tr)

# ---------- heads ----------
def head(g, kind, col, tr, glow):
    face = lambda: g.oval([C - 7, 19, C + 7, 35], SKIN)
    if kind in ('helm', 'horned', 'crest', 'visor'):
        if kind == 'crest': g.poly([(C - 3, 17), (C - 2, 4), (C + 8, 1), (C + 12, 12), (C + 5, 8), (C + 3, 18)], ramp(glow, '#ffe0d0'), None, .9)
        g.poly([(C - 9, 17), (C, 10), (C + 9, 17), (C + 8, 31), (C, 36), (C - 8, 31)], col, tr)
        if kind == 'visor': g.poly([(C - 7, 22), (C + 7, 22), (C + 6, 25), (C - 6, 25)], DARK)
        else: g.poly([(C - 6, 21), (C + 6, 21), (C + 4, 25), (C + 1, 25), (C + 1, 32), (C - 1, 32), (C - 1, 25), (C - 4, 25)], DARK)
        eyes(g, 23, glow)
        g.line([(C, 11), (C, 19)], tr, 1)
        if kind == 'horned': g.pair([(7, 17), (16, 13), (21, 2), (23, 14), (18, 22), (9, 23)], BONE, tr)
    elif kind in ('hood', 'mask', 'deephood'):
        g.poly([(C, 6), (C + 10, 16), (C + 12, 33), (C + 6, 40), (C, 36), (C - 6, 40), (C - 12, 33), (C - 10, 16)], col, tr, .6)
        g.poly([(C - 7, 19), (C, 15), (C + 7, 19), (C + 6, 31), (C, 35), (C - 6, 31)], DARK)
        eyes(g, 24, glow)
        if kind == 'mask': g.poly([(C - 7, 27), (C + 7, 27), (C + 4, 36), (C, 39), (C - 4, 36)], tr, tr)
        if kind == 'deephood': g.gem(C, 14, 3, glow, 4)
    elif kind == 'hat':
        face(); eyes(g, 25, glow)
        g.poly([(C - 6, 29), (C, 31), (C + 6, 29), (C + 4, 40), (C, 46), (C - 4, 40)], ramp('#a8a4b8', '#ffffff'), None, .6)
        g.poly([(C - 8, 20), (C - 4, 7), (C + 3, 2), (C + 13, 0), (C + 6, 8), (C + 8, 20)], col, tr, .6)
        g.oval([C - 17, 16, C + 17, 23], col, tr); g.gem(C, 16, 3, glow, 3)
    elif kind in ('crown', 'hair', 'veil', 'flamehair'):
        if kind == 'veil': g.pair([(5, 16), (11, 21), (13, 40), (7, 36)], col, tr, .6)
        if kind == 'flamehair': g.poly([(C - 10, 30), (C - 13, 13), (C - 7, 18), (C - 6, 3), (C - 1, 12), (C + 4, 0), (C + 6, 13), (C + 13, 7), (C + 10, 30)], col, None, .9)
        face(); eyes(g, 26, glow)
        if kind != 'flamehair': g.pair([(4, 17), (9, 21), (10, 36), (6, 31)], col, None, .6); g.poly([(C - 8, 21), (C, 13), (C + 8, 21), (C, 19)], col)
        if kind == 'crown':
            g.poly([(C - 9, 19), (C - 11, 6), (C - 5, 13), (C, 2), (C + 5, 13), (C + 11, 6), (C + 9, 19)], tr, tr); g.gem(C, 14, 2, glow, 4)
        if kind == 'veil': g.gem(C, 18, 2, glow)
    elif kind == 'skull':
        g.poly([(C - 12, 20), (C, 8), (C + 12, 20), (C + 11, 36), (C, 32), (C - 11, 36)], col, tr, .7)
        g.oval([C - 8, 15, C + 8, 31], BONE, tr); g.poly([(C - 5, 28), (C + 5, 28), (C + 4, 36), (C - 4, 36)], BONE)
        for s in (-1, 1): g.poly([(C + s * 6, 21), (C + s * 2, 22), (C + s * 3, 26), (C + s * 6, 25)], DARK)
        eyes(g, 23, glow)
        for x in (-3, -1, 1, 3): g.px(C + x, 33, '#1a1424'); g.px(C + x, 34, '#1a1424')
    elif kind == 'antlers':
        g.poly([(C - 8, 18), (C, 13), (C + 8, 18), (C + 9, 30), (C + 4, 34), (C - 4, 34), (C - 9, 30)], col, tr, .6)
        g.poly([(C - 6, 21), (C + 6, 21), (C + 4, 30), (C, 33), (C - 4, 30)], DARK); eyes(g, 24, glow)
        for s in (-1, 1):
            X = lambda d: C + s * d
            g.line([(X(5), 17), (X(11), 10), (X(13), 1)], BONE, 3); g.line([(X(11), 10), (X(20), 9), (X(25), 2)], BONE, 2); g.line([(X(18), 9), (X(22), 15)], BONE, 2)
    elif kind == 'leafbeard':
        face(); eyes(g, 25, glow)
        g.poly([(C - 7, 28), (C, 31), (C + 7, 28), (C + 8, 42), (C + 3, 38), (C, 50), (C - 3, 38), (C - 8, 42)], col, None, .9)
        g.poly([(C - 9, 20), (C - 10, 10), (C - 4, 14), (C, 6), (C + 4, 14), (C + 10, 10), (C + 9, 20), (C, 17)], col, tr, .6)
    elif kind == 'gasmask':
        head(g, 'hood', col, tr, glow)
        g.oval([C - 5, 27, C + 5, 38], IRON, tr); g.gem(C, 32, 2, glow)
        g.pair([(4, 31), (10, 34), (11, 44), (8, 44)], DARK, IRON)

# ---------- held things (left hand near x=17, right near x=68) ----------
def weapon(g, kind, col, tr, glow):
    L, R = 18, 68
    if kind == 'sword':
        g.line([(L, 62), (L + 2, 74)], WOOD, 3, tr); g.line([(L - 6, 62), (L + 8, 59)], tr, 3)
        g.poly([(L - 4, 60), (L - 9, 14), (L - 7, 5), (L - 2, 12), (L + 4, 59)], col, SILVER); dots(g, [(L, 58), (L - 6, 12)], glow, 40); g.gem(L, 61, 2, glow, 3)
    elif kind == 'greatsword':
        g.line([(L, 66), (L + 3, 82)], WOOD, 4, tr); g.line([(L - 9, 66), (L + 11, 62)], tr, 4)
        g.poly([(L - 7, 63), (L - 13, 16), (L - 10, 1), (L - 1, 9), (L + 7, 62)], col, tr); dots(g, [(L, 60), (L - 8, 10)], glow, 60); g.gem(L + 1, 64, 3, glow, 6)
    elif kind == 'katana':
        g.line([(L, 60), (L + 3, 72)], DARK, 3, tr); g.line([(L - 4, 60), (L + 5, 58)], tr, 2)
        g.poly([(L - 2, 58), (L - 9, 30), (L - 10, 4), (L - 4, 24), (L + 2, 57)], col, SILVER); dots(g, [(L, 55), (L - 8, 20), (L - 9, 7)], glow, 25)
    elif kind in ('hammer', 'maul'):
        e = 3 if kind == 'maul' else 0
        g.line([(L - 3, 28), (L + 2, 96)], WOOD, 3 + e // 3, tr)
        g.poly([(L - 13 - e, 15 - e), (L + 7 + e, 13 - e), (L + 8 + e, 29 + e), (L - 12 - e, 31 + e)], col, tr); g.gem(L - 3, 22, 4, glow, 10)
    elif kind == 'axe':
        g.line([(L - 2, 14), (L + 2, 96)], WOOD, 3, tr)
        g.poly([(L - 1, 14), (L - 15, 7), (L - 18, 24), (L - 13, 38), (L - 1, 30)], col, tr); g.poly([(L + 1, 18), (L + 10, 14), (L + 10, 30), (L + 1, 27)], col, tr); g.gem(L - 1, 22, 3, glow)
    elif kind == 'spear':
        g.line([(L, 20), (L + 2, 98)], WOOD, 3, tr)
        g.poly([(L, 0), (L + 6, 14), (L, 24), (L - 6, 14)], col, tr); g.gem(L, 14, 2, glow, 5); g.poly([(L - 5, 24), (L + 5, 24), (L + 1, 34), (L - 6, 31)], BLOOD, tr, .8)
    elif kind in ('staff', 'crescent', 'branch', 'flamestaff', 'crystalstaff'):
        g.line([(L - 1, 22), (L + 2, 98)], WOOD, 3, tr)
        if kind == 'crescent': g.poly([(L - 11, 6), (L - 9, 20), (L, 27), (L + 9, 20), (L + 11, 6), (L + 5, 17), (L, 19), (L - 5, 17)], col, tr); g.gem(L, 11, 4, glow, 10)
        elif kind == 'branch':
            for p in ([(L, 26), (L - 11, 18), (L - 10, 7), (L - 3, 5)], [(L, 26), (L + 10, 17), (L + 8, 7), (L + 1, 7)]): g.line(p, WOOD, 3)
            for x, y in ((L - 10, 7), (L + 8, 7), (L - 12, 20), (L + 11, 19), (L - 3, 5)): g.poly([(x, y - 4), (x + 4, y), (x, y + 4), (x - 4, y)], col)
            g.gem(L - 1, 16, 5, glow, 12)
        elif kind == 'flamestaff':
            g.poly([(L - 8, 22), (L - 10, 10), (L - 5, 14), (L - 3, 0), (L + 2, 10), (L + 7, 3), (L + 8, 20), (L, 27)], col, None, .9); g.gem(L - 1, 18, 5, glow, 14)
        elif kind == 'crystalstaff':
            g.poly([(L - 1, -0), (L + 6, 14), (L - 1, 28), (L - 8, 14)], col, tr); g.poly([(L - 10, 12), (L - 6, 20), (L - 10, 28), (L - 13, 20)], col); g.poly([(L + 8, 12), (L + 11, 20), (L + 8, 28), (L + 4, 20)], col); g.gem(L - 1, 14, 3, glow, 10)
        else:
            g.pair([(0, 20), (9, 10), (7, 2), (13, 11), (4, 24)], col, tr, c=L); g.gem(L, 13, 6, glow, 14)
    elif kind == 'scythe':
        g.line([(L + 4, 12), (L, 98)], WOOD, 3, tr)
        g.poly([(L + 7, 10), (L - 4, 3), (L - 13, 8), (L - 17, 27), (L - 10, 15), (L + 4, 16)], col, SILVER); g.gem(L + 4, 13, 3, glow, 6)
    elif kind == 'bow':
        g.line([(L + 4, 10), (L - 6, 22), (L - 9, 38), (L - 4, 50), (L - 9, 62), (L - 6, 78), (L + 4, 92)], col, 3, tr)
        g.line([(L + 4, 10), (L + 4, 92)], BONE, 1); g.gem(L - 4, 50, 3, glow, 7)
        g.line([(L - 8, 50), (L + 12, 50)], WOOD, 1); g.poly([(L - 13, 50), (L - 8, 47), (L - 8, 53)], SILVER)
    elif kind == 'crossbow':
        g.line([(L, 44), (L + 2, 76)], WOOD, 5, tr); g.line([(L - 14, 55), (L - 8, 46), (L, 43), (L + 9, 46), (L + 15, 55)], col, 3, tr)
        g.line([(L - 14, 55), (L, 62), (L + 15, 55)], BONE, 1); g.poly([(L - 3, 35), (L, 27), (L + 3, 35)], SILVER); g.line([(L, 35), (L, 46)], WOOD, 1); g.gem(L, 52, 2, glow, 4)
    elif kind == 'daggers' or kind == 'claws':
        for s in (-1, 1):
            X = lambda d: C + s * d
            if kind == 'daggers':
                g.line([(X(20), 60), (X(23), 68)], WOOD, 3, tr); g.line([(X(18), 69), (X(27), 65)], tr, 2)
                g.poly([(X(21), 69), (X(25), 67), (X(33), 78), (X(34), 94), (X(27), 83)], col, SILVER); dots(g, [(X(23), 72), (X(32), 88)], glow, 14)
            else:
                for d in (0, 5, 10): g.poly([(X(18 + d // 2), 66 + d // 3), (X(28 + d), 78 - d // 3), (X(29 + d), 90 - d), (X(24 + d // 2), 76)], col, tr)
            g.gem(X(21), 66, 2, glow, 4)
    elif kind == 'mace':
        g.line([(L, 34), (L + 3, 76)], WOOD, 3, tr)
        for a in np.linspace(0, 6.28, 7)[:-1]:
            g.poly([(L + np.cos(a - .4) * 6, 26 + np.sin(a - .4) * 6), (L + np.cos(a) * 13, 26 + np.sin(a) * 13), (L + np.cos(a + .4) * 6, 26 + np.sin(a + .4) * 6)], tr, tr)
        g.oval([L - 8, 18, L + 8, 34], col, tr); g.gem(L, 26, 3, glow, 8)
    elif kind == 'lantern':
        g.line([(L + 2, 20), (L + 3, 96)], IRON, 3, tr); g.line([(L + 2, 21), (L - 8, 18), (L - 9, 26)], IRON, 2)
        g.poly([(L - 15, 27), (L - 3, 27), (L - 5, 45), (L - 13, 45)], IRON, tr); g.gem(L - 9, 36, 5, glow, 16)
    # second hand
    if kind == 'staff' and col is BONE: g.gem(R, 56, 4, glow, 8)

def offhand(g, kind, col, tr, glow):
    x = 70
    if kind == 'shield':
        g.poly([(x - 10, 46), (x + 8, 46), (x + 8, 70), (x - 1, 82), (x - 10, 70)], col, tr); g.line([(x - 1, 50), (x - 1, 76)], tr, 2); g.line([(x - 8, 60), (x + 6, 60)], tr, 2); g.gem(x - 1, 60, 3, glow, 4)
    elif kind == 'tower':
        g.poly([(x - 12, 34), (x + 9, 34), (x + 9, 90), (x - 1, 98), (x - 12, 90)], col, tr); g.poly([(x - 8, 40), (x + 5, 40), (x + 5, 86), (x - 1, 91), (x - 8, 86)], IRON, tr); g.gem(x - 1, 62, 5, glow, 5)
    elif kind == 'orb': g.gem(x, 52, 6, glow, 22); g.oval([x - 6, 66, x + 4, 72], SKIN)
    elif kind == 'tome':
        g.poly([(x - 10, 56), (x + 8, 52), (x + 9, 70), (x - 9, 74)], col, tr); g.line([(x - 1, 54), (x, 72)], tr, 1); g.gem(x - 1, 63, 2, glow, 10)
    elif kind == 'flame':
        g.poly([(x - 7, 62), (x - 8, 50), (x - 3, 54), (x - 1, 38), (x + 3, 50), (x + 8, 44), (x + 7, 62), (x, 68)], ramp(glow, '#ffffff'), None, .9); g.gem(x, 57, 3, glow, 12)
    elif kind == 'totem':
        g.poly([(x - 5, 56), (x + 5, 56), (x + 6, 100), (x - 6, 100)], WOOD, tr, .7)
        for y in (64, 78):
            for d in (-3, 2): g.px(x + d, y, glow); g.px(x + d + 1, y, '#ffffff')
        g.pair([(4, 58), (10, 52), (7, 62)], col, BONE, c=x); g.gem(x, 51, 4, glow, 8)
    elif kind == 'trap':
        for a in np.linspace(0, 6.28, 11)[:-1]:
            g.poly([(x + np.cos(a - .2) * 7, 76 + np.sin(a - .2) * 7), (x + np.cos(a) * 11, 76 + np.sin(a) * 11), (x + np.cos(a + .2) * 7, 76 + np.sin(a + .2) * 7)], col, tr)
        g.oval([x - 7, 69, x + 7, 83], IRON, tr); g.gem(x, 76, 3, glow, 5)
    elif kind == 'wisps':
        for wx, wy in ((x, 46), (x + 4, 72), (x - 4, 14), (10, 78)): g.gem(wx, wy, 3, glow, 8)
    elif kind == 'spirit':
        g.poly([(x - 9, 66), (x - 10, 50), (x - 5, 58), (x, 54), (x + 6, 46), (x + 6, 62), (x + 2, 72), (x - 2, 86), (x - 4, 72)], col, None, .9)
        for d in (-5, 1): g.px(x + d, 62, glow); g.px(x + d + 1, 62, '#ffffff')

def build(seed, body, a, b, trim, glow, hd, sh, wp, off='', back=(), metal=SILVER, wide=0, hcol=None):
    g = Art(seed); a = ramp(*a); b = ramp(*b)
    for kind in back:
        if kind == 'cape': cape(g, b, trim)
        elif kind.startswith('wings:'): wings(g, b if kind != 'wings:feather' else ramp('#b8a878', '#fffdf0'), trim, kind[6:])
        elif kind == 'halo': halo(g, glow)
        elif kind == 'ring': halo(g, glow, 22, 12, 30)
        elif kind == 'banner': banner(g, b)
        elif kind == 'quiver': quiver(g, b)
    {'plate': plate, 'leather': leather, 'robe': robe}[body](g, a, b, trim, wide)
    shoulders(g, sh, a if sh != 'flame' else ramp(glow, '#fff0c0'), trim, glow)
    head(g, hd, hcol and ramp(*hcol) or a, trim, glow)
    g.gem(C, 44, 3, glow)
    weapon(g, wp, metal, trim, glow)
    if off: offhand(g, off, a if off not in ('spirit',) else ramp(glow, '#ffffff'), trim, glow)
    return g.a

P = lambda *a, **k: (a, k)
R, DR = ('#7a2020', '#e06a50'), ('#3a1014', '#8a3030')
PATHS = {
 'warrior': [  # Blademaster, Warlord, Juggernaut, Worldbreaker
  P('leather', ('#8a2a1e', '#f08050'), ('#2a1820', '#6a3a44'), GOLD, '#ff9a2a', 'hair', 'cloth', 'katana', '', ('cape',), hcol=('#1a1418', '#4a3a40')),
  P('plate', ('#5a2428', '#b05a50'), ('#7a1a1a', '#d84a38'), BRONZE, '#ff4a2a', 'horned', 'spikes', 'axe', '', ('banner', 'cape')),
  P('plate', ('#6a6250', '#d0c8a8'), ('#4a4038', '#8a7a68'), IRON, '#ffcf6a', 'visor', 'big', 'maul', 'tower', (), wide=4),
  P('plate', ('#2a2430', '#7a6a88'), ('#8a2a10', '#ff8a30'), GOLD, '#ff6a1a', 'crown', 'flame', 'greatsword', '', ('ring', 'cape'), wide=2, hcol=('#e8e0d0', '#ffffff'))],
 'mage': [  # Archmage, Frost Lich, Pyromancer, Chronomancer
  P('robe', ('#3a2a80', '#8a70e0'), ('#5a3a9a', '#b090ff'), GOLD, '#c890ff', 'hat', 'cloth', 'staff', 'tome', ('cape',)),
  P('robe', ('#1e4a6a', '#6ac0e0'), ('#b0d8e8', '#ffffff'), SILVER, '#9ff0ff', 'skull', 'crystal', 'crystalstaff', '', ('cape', 'wings:crystal')),
  P('robe', ('#8a2a10', '#ff8a2a'), ('#3a1418', '#8a3a30'), GOLD, '#ffd040', 'flamehair', 'flame', 'flamestaff', 'flame', (), hcol=('#d0400a', '#ffd040')),
  P('robe', ('#14384a', '#3aa0b0'), ('#b8902a', '#fff0a0'), GOLD, '#6fffe8', 'deephood', 'plate', 'crescent', 'orb', ('ring', 'cape'))],
 'warlock': [  # Soul Reaper, Demon Binder, Hexlord, Voidcaller
  P('robe', ('#14483e', '#3fb8a0'), ('#1a1424', '#4a3a60'), SILVER, '#3fffd0', 'deephood', 'skull', 'scythe', 'wisps', ('cape',)),
  P('leather', ('#6a1a28', '#c04a58'), ('#2a1020', '#6a2a48'), GOLD, '#ff7a2a', 'horned', 'spikes', 'staff', 'flame', ('wings:bat',), metal=BONE),
  P('robe', ('#2e4a18', '#8ac840'), ('#3a2458', '#7a50a8'), BONE, '#a8ff4a', 'skull', 'fur', 'lantern', 'tome', ()),
  P('robe', ('#1a1030', '#5a3a9a'), ('#6a1a8a', '#d050ff'), SILVER, '#e050ff', 'visor', 'crystal', 'crystalstaff', 'orb', ('ring', 'wings:crystal', 'cape'), hcol=('#140a24', '#3a2060'))],
 'paladin': [  # Lightwarden, Crusader, Guardian, Seraph
  P('plate', ('#8a8272', '#f6ecd0'), ('#2a3a78', '#6f8ae0'), GOLD, '#ffd24a', 'crest', 'plate', 'hammer', 'shield', ('cape',)),
  P('plate', ('#7c8496', '#eef2ff'), ('#8a1a1a', '#e04a3a'), GOLD, '#ffe080', 'visor', 'plate', 'greatsword', '', ('banner', 'cape')),
  P('plate', ('#2a5a56', '#8ad8c8'), ('#14383a', '#3a807a'), SILVER, '#aafff0', 'helm', 'big', 'mace', 'tower', (), wide=2),
  P('plate', ('#b09a5a', '#fff8d8'), ('#b8a878', '#ffffff'), GOLD, '#fff6a0', 'crown', 'plate', 'spear', '', ('wings:feather', 'halo'), hcol=('#d8b84a', '#fff4b0'))],
 'hunter': [  # Beastlord, Sharpshooter, Trapper, Starfall Ranger
  P('leather', ('#5a4026', '#b48a52'), ('#2c5a30', '#6fae50'), BONE, '#ffb43a', 'antlers', 'fur', 'spear', 'spirit', ('cape',)),
  P('leather', ('#2c4a5a', '#6aa0b8'), ('#1e2a38', '#4a6478'), SILVER, '#7fd8ff', 'mask', 'cloth', 'crossbow', '', ('quiver', 'cape'), metal=IRON),
  P('leather', ('#6a5a2a', '#c8b060'), ('#3a3418', '#7a6a30'), BRONZE, '#ff7a2a', 'hair', 'fur', 'axe', 'trap', ('quiver',), hcol=('#7a3a18', '#e08a40')),
  P('leather', ('#1e2260', '#6a70d0'), ('#141840', '#3a4090'), GOLD, '#bfe0ff', 'deephood', 'crystal', 'bow', 'wisps', ('ring', 'quiver', 'cape'), metal=GOLD)],
 'rogue': [  # Nightblade, Duelist, Venomancer, Deathless Shade
  P('leather', ('#2e2a48', '#6a639a'), ('#1c1830', '#453c6c'), SILVER, '#b060ff', 'mask', 'cloth', 'daggers', '', ('cape',)),
  P('leather', ('#7a1a30', '#d0485a'), ('#1a1424', '#453450'), GOLD, '#ffd060', 'hair', 'plate', 'katana', 'orb', ('cape',), hcol=('#d8b060', '#fff0b0')),
  P('leather', ('#2a5a1a', '#80d840'), ('#1a2a14', '#3a5a28'), BRONZE, '#a8ff30', 'gasmask', 'spikes', 'claws', 'wisps', ()),
  P('leather', ('#14101c', '#453c58'), ('#1a2a3a', '#3a6a80'), IRON, '#5ff0ff', 'skull', 'skull', 'daggers', '', ('wings:bat', 'ring'))],
 'priest': [  # Oracle, Shadow Priest, Inquisitor, Archon
  P('robe', ('#9a96a8', '#fffaf0'), ('#4a3a72', '#9c88d8'), GOLD, '#8fe8ff', 'veil', 'cloth', 'staff', 'orb', ('halo',), hcol=('#c8c0d8', '#ffffff')),
  P('robe', ('#2a1a40', '#6a4a98'), ('#14101c', '#3a2a50'), SILVER, '#c060ff', 'mask', 'spikes', 'crescent', 'spirit', ('cape',)),
  P('robe', ('#6a1a18', '#b8403a'), ('#b0a890', '#fff8e8'), GOLD, '#ffb040', 'crest', 'plate', 'flamestaff', 'tome', ()),
  P('robe', ('#b09a60', '#fffbe8'), ('#2a6a9a', '#8fd8ff'), GOLD, '#ffffff', 'crown', 'crystal', 'crescent', '', ('ring', 'wings:crystal', 'halo'), hcol=('#d8e8ff', '#ffffff'))],
 'shaman': [  # Stormcaller, Tidecaller, Spiritwalker, Tempest Ascendant
  P('leather', ('#17505c', '#3fb0c0'), ('#4a3624', '#a8845a'), BRONZE, '#5ff0ff', 'horned', 'fur', 'staff', 'totem', (), metal=BONE),
  P('robe', ('#14566a', '#48c8c0'), ('#b0d8d0', '#f0fffa'), SILVER, '#7fffd8', 'veil', 'crystal', 'spear', 'orb', ('cape',), hcol=('#2a8a8a', '#a0f0e0')),
  P('robe', ('#3a3060', '#9a88d8'), ('#6a6a90', '#d0d0f0'), BONE, '#d0b8ff', 'skull', 'fur', 'lantern', 'spirit', ('cape',)),
  P('plate', ('#1e2a66', '#6a80e0'), ('#123048', '#2a80b0'), GOLD, '#bff4ff', 'horned', 'flame', 'maul', 'wisps', ('ring', 'cape'))],
 'druid': [  # Archdruid, Wildheart, Stargazer, Worldtree
  P('robe', ('#5a3a1e', '#b07a3a'), ('#2a561e', '#82c850'), BRONZE, '#7fe05a', 'antlers', 'leaves', 'branch', '', ('cape',), metal=ramp('#2a561e', '#82c850')),
  P('leather', ('#6a3a18', '#d08a38'), ('#4a2a14', '#8a5a2a'), BONE, '#ffcf40', 'hair', 'fur', 'claws', '', (), metal=BONE, hcol=('#a04a14', '#f0a040')),
  P('robe', ('#24285a', '#7078c0'), ('#3a2a68', '#9080d0'), SILVER, '#c0d0ff', 'hat', 'cloth', 'crescent', 'orb', ('ring', 'cape'), metal=SILVER),
  P('plate', ('#4a3020', '#987048'), ('#245020', '#72bc48'), GOLD, '#c8ff6a', 'leafbeard', 'leaves', 'branch', 'wisps', ('wings:crystal', 'halo'), metal=ramp('#245020', '#a0e060'), wide=3, hcol=('#245020', '#90d050'))],
}

def key(c, i): return c + '+' + (str(i) if i else '')

def sprites():
    out = {}
    for n, (c, paths) in enumerate(PATHS.items()):
        for i, (a, k) in enumerate(paths):
            im = Image.fromarray(np.clip(build(100 + n * 4 + i, *a, **k), 0, 255).astype(np.uint8), 'RGBA')
            im.save(Path(__file__).parent / 'custom' / 'paths' / f'{c}_{i}.png')
            out[key(c, i)] = frame(im)
    return out

if __name__ == '__main__':
    f = Path(__file__).resolve().parent.parent / 'src' / 'assets.js'
    art = json.loads(f.read_text()[len('const ART='):].rstrip().rstrip(';'))
    s = sprites()
    for k, im in s.items(): art[k] = [uri(x) for x in walk(im)]
    f.write_text('const ART=' + json.dumps(art) + ';\n')
    sheet = Image.new('RGBA', (4 * 176, 9 * 224), (52, 70, 47, 255))
    for n, c in enumerate(PATHS):
        for i in range(4): sheet.alpha_composite(s[key(c, i)].resize((176, 224), Image.NEAREST), (i * 176, n * 224))
    sheet.save('/tmp/run/paths.png'); sheet.crop((0, 0, 704, 1120)).save('/tmp/run/p1.png'); sheet.crop((0, 1120, 704, 2016)).save('/tmp/run/p2.png')
    print(len(s), f.stat().st_size)
