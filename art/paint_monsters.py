"""Hand-composed pixel monsters and bosses in the same ornate style as the heroes.
Canvases match the old sprites, and every creature fills at least as much of it, so nothing shrinks in game."""
from pathlib import Path
import numpy as np
from PIL import Image
import paint_heroes as ph
from paint_heroes import ramp, GOLD, SILVER, BRONZE, WOOD, BONE, DARK

OUT = Path(__file__).parent / 'monsters'

def canvas(seed, boss=False):
    ph.W, ph.H = (187, 227) if boss else (96, 120)
    return ph.Art(seed)

def save(g, name):
    Image.fromarray(np.clip(g.a, 0, 255).astype(np.uint8), 'RGBA').save(OUT / f'{name}.png')

def mirror(g, c, pts, col, trim=None, folds=0):
    for s in (-1, 1): g.poly([(c + s * x, y) for x, y in pts], col, trim, folds)

def eyes(g, c, y, dx, col, r=1):
    for s in (-1, 1):
        g.oval([c + s * dx - r - 1, y - r, c + s * dx + r + 1, y + r], ramp(col, '#ffffff'))
        g.px(int(c + s * dx), int(y), '#ffffff')

def fangs(g, c, y, xs, length, col=BONE):
    for x in xs: g.poly([(c + x - 2, y), (c + x + 2, y), (c + x, y + length)], col)

def imp():
    g = canvas(21); skin = ramp('#3e6a24', '#a8e060'); rag = ramp('#5a2a1e', '#a85a3a'); c = 48
    mirror(g, c, [(6, 76), (16, 78), (19, 95), (7, 95)], skin, BRONZE)
    g.tatters(rag, BRONZE, 62, 15, n=6, low=90, c=c)
    g.poly([(c - 13, 55), (c + 13, 55), (c + 10, 76), (c - 10, 76)], skin, None, .4)
    mirror(g, c, [(11, 56), (24, 66), (29, 80), (22, 78), (10, 68)], skin, BRONZE)
    for s in (-1, 1): fangs(g, c + s * 26, 78, (-3, 0, 3), 7)
    mirror(g, c, [(12, 40), (36, 26), (31, 36), (34, 40), (26, 43), (27, 49), (13, 52)], skin, BRONZE)
    mirror(g, c, [(18, 40), (30, 32), (22, 44)], ramp('#7a3a4a', '#e08a90'))
    g.poly([(c - 15, 34), (c, 28), (c + 15, 34), (c + 17, 48), (c + 8, 60), (c, 63), (c - 8, 60), (c - 17, 48)], skin, BRONZE)
    mirror(g, c, [(7, 32), (14, 18), (18, 20), (13, 34)], BONE, BONE)
    eyes(g, c, 45, 7, '#ffd020', 2)
    g.poly([(c - 10, 53), (c, 56), (c + 10, 53), (c + 5, 58), (c - 5, 58)], DARK); fangs(g, c, 53, (-6, 6), 7)
    mirror(g, c, [(3, 38), (14, 40), (12, 42), (3, 41)], DARK)
    g.gem(c, 70, 3, '#ff9a2a', 3)
    save(g, 'imp')

def bat():
    g = canvas(22); hide = ramp('#3a2a5c', '#9a78d0'); web = ramp('#2a1840', '#6a4098'); c = 48
    mirror(g, c, [(6, 50), (22, 30), (46, 28), (43, 40), (47, 52), (37, 50), (36, 66), (27, 55), (22, 72), (15, 60), (7, 70)], web, SILVER, .9)
    for s in (-1, 1):
        for tip in ((45, 29), (46, 52), (36, 65), (22, 71)): g.line([(c + s * 8, 50), (c + s * 22, 33), (c + s * tip[0], tip[1])], hide, 2)
        fangs(g, c + s * 22, 25, (0,), 7)
    g.oval([c - 13, 38, c + 13, 70], hide, SILVER)
    mirror(g, c, [(4, 42), (15, 22), (14, 46)], hide, SILVER)
    mirror(g, c, [(7, 40), (12, 30), (11, 42)], ramp('#7a3a6a', '#e08ac0'))
    eyes(g, c, 50, 6, '#ff3a5a', 2)
    g.poly([(c - 7, 57), (c + 7, 57), (c + 4, 64), (c - 4, 64)], DARK); fangs(g, c, 57, (-4, 4), 8)
    g.gem(c, 43, 2, '#ff60d0', 2)
    save(g, 'bat')

def brute():
    g = canvas(23); skin = ramp('#6a4428', '#d09860'); plate = ramp('#4a4250', '#a098ac'); c = 48
    mirror(g, c, [(7, 74), (23, 74), (27, 96), (6, 96)], skin, BRONZE)
    g.tatters(ramp('#4a1e1a', '#8a3a30'), BRONZE, 68, 18, n=6, low=92, c=c)
    g.poly([(c - 27, 32), (c, 24), (c + 27, 32), (c + 19, 74), (c - 19, 74)], skin, BRONZE, .5)
    mirror(g, c, [(21, 36), (40, 42), (46, 66), (47, 86), (32, 88), (29, 66), (20, 54)], skin, BRONZE, .5)
    mirror(g, c, [(30, 70), (48, 70), (48, 82), (30, 82)], plate, GOLD)
    mirror(g, c, [(13, 30), (32, 22), (46, 40), (38, 46), (20, 44)], plate, GOLD)
    mirror(g, c, [(26, 28), (36, 6), (38, 30)], BONE, BONE)
    g.line([(c - 20, 40), (c + 18, 72)], DARK, 5, BRONZE); g.gem(c, 57, 5, '#ff7a2a', 7)
    g.poly([(c - 13, 22), (c, 14), (c + 13, 22), (c + 12, 40), (c, 47), (c - 12, 40)], skin, BRONZE)
    mirror(g, c, [(2, 24), (13, 22), (12, 27), (3, 28)], DARK)
    eyes(g, c, 29, 6, '#ffb020', 1)
    g.poly([(c - 8, 36), (c + 8, 36), (c + 6, 42), (c - 6, 42)], DARK); fangs(g, c, 43, (-7, 7), -10)
    save(g, 'brute')

def hexer():
    g = canvas(24); robe = ramp('#12545a', '#3cc0b0'); inner = ramp('#241438', '#5a3a80'); c = 48
    g.pair([(8, 40), (22, 56), (24, 92), (16, 86), (13, 98), (6, 80)], inner, SILVER, .9, c=c)
    g.tatters(robe, SILVER, 66, 18, n=7, low=98, c=c)
    g.poly([(c - 11, 42), (c + 11, 42), (c + 8, 68), (c - 8, 68)], robe, SILVER, .5)
    g.pair([(8, 44), (15, 43), (23, 62), (25, 74), (17, 76), (9, 58)], robe, SILVER, .6, c=c)
    for s in (-1, 1): g.oval([c + s * 21 - 3, 72, c + s * 21 + 3, 80], BONE)
    g.poly([(c - 10, 26), (c, 20), (c + 10, 26), (c + 9, 39), (c + 4, 45), (c - 4, 45), (c - 9, 39)], BONE, BONE)
    mirror(g, c, [(2, 30), (8, 30), (7, 35), (3, 35)], DARK); eyes(g, c, 32, 5, '#40ffe0', 1)
    fangs(g, c, 41, (-4, 0, 4), 4, DARK)
    g.poly([(c - 19, 27), (c + 19, 27), (c + 11, 21), (c + 6, 12), (c + 10, 3), (c - 2, 9), (c - 11, 21)], inner, GOLD, .4)
    g.gem(c + 1, 22, 3, '#40ffe0', 4)
    g.line([(c + 27, 24), (c + 25, 98)], WOOD, 3, BRONZE)
    g.pair([(1, 24), (7, 14), (5, 6), (9, 14), (8, 24)], BONE, BONE, c=c + 27)
    g.gem(c + 27, 14, 6, '#38ffd8', 12)
    g.gem(c, 55, 3, '#40ffe0')
    save(g, 'hexer')

def tick():
    g = canvas(25); shell = ramp('#7a2a10', '#f08030'); leg = ramp('#2a1610', '#8a4a30'); c = 48
    for s in (-1, 1):
        for i, (kx, ky, fx, fy) in enumerate(((22, 46, 32, 78), (31, 52, 38, 88), (33, 62, 36, 96), (25, 72, 25, 97))):
            g.line([(c + s * 10, 66 + i * 4), (c + s * kx, ky), (c + s * fx, fy)], leg, 4, BRONZE)
    g.oval([c - 24, 44, c + 24, 84], shell, BRONZE)
    g.line([(c, 46), (c, 70)], DARK, 2)
    for x, y, r in ((-12, 56, 5), (12, 56, 5), (-7, 69, 3), (8, 69, 3), (0, 50, 3)): g.gem(c + x, y, r, '#ffd830', 2)
    g.oval([c - 13, 70, c + 13, 92], ramp('#3a1a10', '#a85030'), BRONZE)
    eyes(g, c, 79, 6, '#ff2020', 2); eyes(g, c, 73, 3, '#ff6020', 1)
    mirror(g, c, [(3, 86), (10, 86), (9, 98), (4, 93)], BONE, BONE)
    save(g, 'tick')

def knight():
    g = canvas(26); plate = ramp('#3c4458', '#c0cce8'); cape = ramp('#3a1450', '#8a3ab0'); c = 46
    g.pair([(9, 32), (24, 50), (30, 90), (20, 84), (16, 96), (8, 70)], cape, SILVER, .9, c=c)
    mirror(g, c, [(3, 66), (13, 66), (15, 88), (17, 95), (4, 95)], plate, SILVER)
    g.poly([(c - 14, 36), (c + 14, 36), (c + 10, 56), (c + 9, 68), (c - 9, 68), (c - 10, 56)], plate, SILVER)
    g.poly([(c - 5, 55), (c + 5, 55), (c + 6, 80), (c, 88), (c - 6, 80)], cape, SILVER, .5)
    mirror(g, c, [(11, 38), (20, 42), (24, 60), (25, 70), (17, 70), (12, 54)], plate, SILVER)
    mirror(g, c, [(6, 32), (19, 28), (28, 40), (21, 44), (10, 42)], plate, SILVER)
    mirror(g, c, [(16, 30), (27, 18), (24, 34)], plate, SILVER)
    g.gem(c, 46, 5, '#b060ff', 4)
    g.poly([(c - 10, 16), (c, 9), (c + 10, 16), (c + 9, 33), (c, 38), (c - 9, 33)], plate, SILVER)
    g.line([(c - 7, 23), (c + 7, 23)], DARK, 3); g.line([(c, 23), (c, 33)], DARK, 2); eyes(g, c, 23, 5, '#d070ff', 1)
    g.poly([(c - 2, 10), (c + 1, 4), (c + 9, 5), (c + 4, 12)], cape, SILVER)
    g.line([(c + 27, 66), (c + 29, 76)], WOOD, 4, GOLD); g.line([(c + 20, 66), (c + 35, 63)], GOLD, 3)
    g.poly([(c + 23, 64), (c + 24, 12), (c + 29, 4), (c + 33, 12), (c + 31, 63)], SILVER, SILVER)
    g.line([(c + 28, 14), (c + 28, 58)], ramp('#6a3aa0', '#d090ff'), 1)
    g.poly([(c - 35, 46), (c - 15, 46), (c - 15, 66), (c - 25, 82), (c - 35, 66)], plate, GOLD); g.gem(c - 25, 60, 5, '#b060ff')
    save(g, 'knight')

B = 93   # boss centre line

def grubmaw():
    g = canvas(31, True); skin = ramp('#3a6018', '#a8d850'); belly = ramp('#7a8a3a', '#e8e090')
    mirror(g, B, [(20, 148), (56, 148), (64, 180), (22, 180)], skin, BRONZE)
    g.poly([(B - 66, 92), (B - 46, 58), (B, 46), (B + 46, 58), (B + 66, 92), (B + 60, 146), (B + 30, 168), (B - 30, 168), (B - 60, 146)], skin, BRONZE, .4)
    mirror(g, B, [(55, 84), (76, 100), (86, 140), (84, 168), (60, 170), (56, 132), (46, 112)], skin, BRONZE, .4)
    for s in (-1, 1): fangs(g, B + s * 72, 166, (-9, 0, 9), 13)
    for x, y, r in ((-44, 66, 7), (-24, 54, 9), (0, 48, 7), (28, 55, 10), (47, 70, 6), (-58, 90, 6), (60, 94, 7)): g.gem(B + x, y, r, '#e8ff60', 3)
    g.oval([B - 46, 110, B + 46, 166], belly, BRONZE)
    g.poly([(B - 52, 92), (B - 20, 100), (B + 20, 100), (B + 52, 92), (B + 38, 128), (B, 140), (B - 38, 128)], DARK, ramp('#6a2a2a', '#d06a5a'))
    fangs(g, B, 96, range(-42, 43, 12), 17); fangs(g, B, 133, range(-28, 29, 11), -15)
    g.poly([(B - 12, 120), (B + 12, 118), (B + 8, 146), (B + 2, 156), (B - 7, 140)], ramp('#8a2a4a', '#f07090'))
    eyes(g, B, 74, 24, '#ffb020', 5); eyes(g, B, 65, 9, '#ffb020', 2)
    g.line([(B - 56, 142), (B, 162), (B + 56, 142)], WOOD, 6, GOLD)
    for x in (-34, -12, 12, 34): g.oval([B + x - 6, 155 - abs(x) // 5, B + x + 6, 168 - abs(x) // 5], BONE, BONE)
    save(g, 'Grubmaw the Hungry')

def matron():
    g = canvas(32, True); gown = ramp('#36145a', '#9a50d0'); pale = ramp('#8a86a8', '#f4f0ff'); veil = ramp('#1a0c2c', '#4a2a70')
    g.pair([(16, 60), (52, 30), (58, 74), (74, 96), (60, 104), (66, 150), (40, 130), (34, 170), (18, 110)], veil, SILVER, .9, c=B)
    g.tatters(gown, SILVER, 118, 48, n=9, low=192, c=B)
    g.poly([(B - 22, 74), (B + 22, 74), (B + 16, 112), (B + 34, 150), (B - 34, 150), (B - 16, 112)], gown, SILVER, .7)
    g.pair([(16, 78), (30, 76), (56, 92), (72, 68), (76, 74), (60, 108), (36, 100), (18, 92)], gown, SILVER, .5, c=B)
    for s in (-1, 1):
        g.line([(B + s * 70, 74), (B + s * 74, 58)], pale, 5)
        for dx in (-7, 0, 7): g.line([(B + s * 74, 60), (B + s * 74 + dx, 44)], pale, 2)
        g.gem(B + s * 74, 44, 9, '#e060ff', 14)
    g.oval([B - 19, 34, B + 19, 76], pale, SILVER)
    mirror(g, B, [(5, 51), (14, 49), (12, 56), (6, 56)], DARK); eyes(g, B, 53, 9, '#ff50e0', 2)
    g.line([(B - 6, 67), (B, 65), (B + 6, 67)], DARK, 2)
    for s in (-1, 1): g.line([(B + s * 10, 58), (B + s * 11, 72)], ramp('#5a2a8a', '#b070e0'), 1)
    g.poly([(B - 24, 38), (B - 27, 10), (B - 15, 24), (B - 10, 2), (B, 20), (B + 10, 2), (B + 15, 24), (B + 27, 10), (B + 24, 38)], veil, GOLD)
    g.gem(B, 28, 6, '#ff70ff', 8); g.gem(B, 92, 8, '#d050ff', 12)
    g.line([(B, 104), (B, 146)], GOLD, 3)
    for y in (116, 132): g.gem(B, y, 4, '#ff90ff')
    save(g, 'The Pale Matron')

def vorlag():
    g = canvas(33, True); skin = ramp('#5c0e16', '#d83a3a'); plate = ramp('#2a1e34', '#8a7098'); wing = ramp('#28060e', '#8a1a2a')
    mirror(g, B, [(26, 62), (52, 18), (93, 2), (86, 36), (93, 70), (76, 62), (78, 104), (60, 84), (52, 118), (36, 92)], wing, BRONZE, .9)
    for s in (-1, 1):
        for tip in ((93, 70), (77, 103), (52, 117)): g.line([(B + s * 30, 70), (B + s * 58, 26), (B + s * tip[0], tip[1])], skin, 3)
    mirror(g, B, [(10, 130), (38, 130), (44, 162), (46, 178), (16, 178), (20, 156)], skin, BRONZE)
    g.tatters(plate, GOLD, 118, 30, n=7, low=170, c=B)
    g.poly([(B - 44, 66), (B, 54), (B + 44, 66), (B + 28, 122), (B - 28, 122)], skin, BRONZE, .3)
    mirror(g, B, [(36, 70), (58, 82), (70, 118), (72, 140), (52, 142), (46, 114), (32, 94)], skin, BRONZE)
    for s in (-1, 1): fangs(g, B + s * 62, 140, (-8, 0, 8), 14)
    mirror(g, B, [(22, 60), (50, 50), (68, 78), (54, 86), (34, 80)], plate, GOLD)
    mirror(g, B, [(44, 56), (64, 32), (60, 66)], BONE, BONE)
    g.poly([(B - 20, 84), (B + 20, 84), (B + 13, 116), (B - 13, 116)], plate, GOLD); g.gem(B, 98, 11, '#ff5020', 16)
    g.poly([(B - 22, 34), (B, 24), (B + 22, 34), (B + 24, 60), (B + 10, 76), (B, 80), (B - 10, 76), (B - 24, 60)], skin, BRONZE)
    mirror(g, B, [(14, 36), (42, 28), (52, 4), (46, 34), (22, 48)], BONE, BONE)
    mirror(g, B, [(3, 44), (20, 40), (18, 47), (4, 49)], DARK); eyes(g, B, 49, 10, '#ffc020', 2)
    g.poly([(B - 14, 60), (B + 14, 60), (B + 8, 72), (B - 8, 72)], DARK); fangs(g, B, 60, (-10, -3, 3, 10), 8)
    g.poly([(B - 16, 32), (B - 18, 16), (B - 8, 26), (B, 10), (B + 8, 26), (B + 18, 16), (B + 16, 32)], GOLD, GOLD); g.gem(B, 27, 3, '#ff3020', 5)
    save(g, 'Vorlag, Lord of Dusk')

def cinderjaw():
    g = canvas(34, True); rock = ramp('#2c1c18', '#8a6a5a'); lava = ramp('#a83008', '#ffc040')
    for s in (-1, 1):
        g.line([(B + s * 30, 110), (B + s * 68, 130), (B + s * 70, 178)], rock, 20, BRONZE)
        g.line([(B + s * 20, 130), (B + s * 38, 150), (B + s * 34, 180)], rock, 18, BRONZE)
        for x in (34, 70): fangs(g, B + s * x, 174, (-7, 0, 7), 10)
    g.poly([(B - 58, 70), (B - 30, 40), (B, 52), (B + 30, 40), (B + 58, 70), (B + 46, 134), (B, 150), (B - 46, 134)], rock, BRONZE, .6)
    for x, h in ((-48, 34), (-30, 50), (-8, 40), (14, 54), (36, 44), (52, 30)): g.poly([(B + x - 9, 64), (B + x + 9, 64), (B + x + 2, 64 - h)], rock, BRONZE)
    for pts in ([(-42, 70), (-30, 92), (-38, 116)], [(40, 72), (28, 96), (36, 120)], [(-8, 56), (2, 74), (-6, 90)]):
        g.line([(B + x, y) for x, y in pts], lava, 4)
    g.poly([(B - 40, 92), (B, 76), (B + 40, 92), (B + 34, 118), (B, 130), (B - 34, 118)], rock, BRONZE)
    g.poly([(B - 32, 122), (B, 134), (B + 32, 122), (B + 24, 156), (B, 166), (B - 24, 156)], rock, BRONZE)
    g.poly([(B - 30, 120), (B, 130), (B + 30, 120), (B + 20, 150), (B - 20, 150)], lava)
    fangs(g, B, 118, range(-27, 28, 9), 15); fangs(g, B, 154, range(-18, 19, 9), -14)
    eyes(g, B, 99, 18, '#ffd020', 5)
    mirror(g, B, [(26, 88), (58, 60), (74, 28), (66, 72), (40, 100)], BONE, BONE)
    g.gem(B, 86, 7, '#ff8020', 12)
    save(g, 'Cinderjaw')

def regent():
    g = canvas(35, True); robe = ramp('#14323c', '#3a8a90'); iron = ramp('#343848', '#a8b4c8')
    g.pair([(22, 62), (60, 84), (74, 170), (52, 156), (44, 182), (20, 130)], ramp('#0c1c24', '#24505c'), SILVER, .9, c=B)
    g.tatters(robe, SILVER, 118, 42, n=9, low=184, c=B)
    g.poly([(B - 30, 66), (B + 30, 66), (B + 20, 128), (B - 20, 128)], DARK)
    for i, y in enumerate(range(76, 120, 11)):
        for s in (-1, 1): g.line([(B, y), (B + s * (24 - i * 3), y - 5), (B + s * (26 - i * 3), y + 4)], BONE, 4)
    g.line([(B, 68), (B, 128)], BONE, 6); g.gem(B, 92, 9, '#40ffd0', 14)
    mirror(g, B, [(20, 62), (48, 48), (66, 74), (50, 82), (28, 78)], iron, GOLD)
    mirror(g, B, [(40, 52), (52, 22), (56, 56)], BONE, BONE)
    for s in (-1, 1):
        g.line([(B + s * 48, 74), (B + s * 64, 108), (B + s * 60, 134)], BONE, 8)
        for dx in (-7, 0, 7): g.line([(B + s * 60, 132), (B + s * 60 + dx, 150)], BONE, 3)
    g.oval([B - 24, 20, B + 24, 64], BONE, BONE)
    g.poly([(B - 15, 54), (B + 15, 54), (B + 10, 72), (B - 10, 72)], BONE, BONE)
    mirror(g, B, [(5, 36), (18, 34), (17, 47), (7, 47)], DARK); eyes(g, B, 41, 11, '#40ffd0', 2)
    g.poly([(B - 3, 48), (B + 3, 48), (B, 55)], DARK); fangs(g, B, 57, range(-9, 10, 6), 7, DARK)
    g.poly([(B - 28, 30), (B - 32, 4), (B - 18, 18), (B - 10, 0), (B, 16), (B + 10, 0), (B + 18, 18), (B + 32, 4), (B + 28, 30)], GOLD, GOLD)
    for x in (-18, 0, 18): g.gem(B + x, 23, 4, '#40ffd0', 2)
    g.line([(B + 76, 20), (B + 62, 182)], WOOD, 6, BRONZE)
    g.poly([(B + 76, 22), (B + 54, 8), (B + 20, 18), (B + 50, 22), (B + 74, 36)], iron, SILVER)
    save(g, 'The Bone Regent')

def sythra():
    g = canvas(36, True); leg = ramp('#1a1e44', '#6a7ad0'); glass = ramp('#1e5a78', '#a8f0ff')
    for s in (-1, 1):
        for i, (kx, ky, fx, fy) in enumerate(((52, 38, 88, 104), (70, 70, 90, 148), (66, 102, 78, 180), (42, 128, 44, 184))):
            g.line([(B + s * 18, 104 + i * 9), (B + s * kx, ky), (B + s * fx, fy)], leg, 9, SILVER)
            g.gem(B + s * kx, ky + 2, 4, '#80e8ff')
    g.oval([B - 46, 52, B + 46, 138], ramp('#141838', '#4a54a0'), SILVER)
    for x, y, r in ((0, 72, 14), (-24, 94, 9), (24, 94, 9), (0, 106, 6)): g.gem(B + x, y, r, '#70e0ff', 8)
    g.poly([(B - 20, 112), (B + 20, 112), (B + 26, 140), (B, 158), (B - 26, 140)], leg, SILVER)
    g.poly([(B - 15, 88), (B + 15, 88), (B + 11, 122), (B - 11, 122)], glass, SILVER)
    g.oval([B - 17, 62, B + 17, 98], ramp('#8a86a8', '#f4f0ff'), SILVER)
    g.poly([(B - 20, 72), (B - 26, 44), (B - 10, 58), (B, 34), (B + 10, 58), (B + 26, 44), (B + 20, 72)], glass, SILVER)
    eyes(g, B, 80, 7, '#40d8ff', 2); eyes(g, B, 73, 3, '#40d8ff', 1)
    eyes(g, B, 132, 12, '#ff4060', 4); eyes(g, B, 124, 4, '#ff4060', 2)
    mirror(g, B, [(6, 142), (18, 140), (14, 172), (8, 160)], BONE, BONE)
    save(g, 'Sythra the Glass Widow')

def charger():
    g = canvas(27); hide = ramp('#4a3a4e', '#b090b8'); c = 48
    mirror(g, c, [(8, 72), (20, 72), (21, 96), (8, 96)], hide, BRONZE)
    g.poly([(c - 30, 46), (c, 34), (c + 30, 46), (c + 24, 78), (c - 24, 78)], hide, BRONZE, .7)
    for x in (-20, -10, 0, 10, 20): g.poly([(c + x - 5, 42), (c + x + 5, 42), (c + x, 24)], BONE, BONE)
    g.oval([c - 18, 50, c + 18, 88], hide, BRONZE)
    mirror(g, c, [(12, 58), (34, 44), (40, 26), (32, 40), (16, 48)], BONE, BONE)
    eyes(g, c, 66, 8, '#ff5030', 2)
    g.oval([c - 10, 72, c + 10, 86], ramp('#8a5060', '#f0a0b0')); g.px(c - 4, 79, '#201018'); g.px(c + 4, 79, '#201018')
    fangs(g, c, 85, (-12, 12), -11)
    save(g, 'charger')

def mender():
    g = canvas(28); robe = ramp('#2a5a2a', '#a8e878'); c = 48
    g.tatters(robe, GOLD, 62, 20, n=7, low=96, c=c)
    g.poly([(c - 12, 44), (c + 12, 44), (c + 10, 66), (c - 10, 66)], robe, GOLD, .5)
    g.pair([(8, 46), (17, 46), (25, 66), (18, 68), (10, 58)], robe, GOLD, .6, c=c)
    g.oval([c - 10, 26, c + 10, 46], ramp('#6a7a4a', '#c8d8a0'), GOLD)
    eyes(g, c, 35, 4, '#fff070', 1)
    g.poly([(c - 16, 30), (c, 10), (c + 16, 30), (c, 25)], robe, GOLD)
    g.line([(c - 26, 28), (c - 24, 96)], WOOD, 3, BRONZE); g.gem(c - 26, 20, 6, '#a0ff60', 14)
    g.gem(c, 55, 4, '#a0ff60', 4)
    save(g, 'mender')

def caller():
    g = canvas(29); robe = ramp('#5a1430', '#d04878'); c = 48
    g.pair([(10, 34), (30, 44), (32, 88), (22, 78), (18, 96), (8, 66)], ramp('#2a0c1c', '#6a2048'), BRONZE, .9, c=c)
    g.tatters(robe, BRONZE, 60, 18, n=6, low=96, c=c)
    g.poly([(c - 13, 40), (c + 13, 40), (c + 9, 66), (c - 9, 66)], robe, BRONZE, .5)
    g.poly([(c, 12), (c + 14, 26), (c + 13, 44), (c, 38), (c - 13, 44), (c - 14, 26)], robe, BRONZE, .5)
    g.poly([(c - 8, 26), (c + 8, 26), (c + 6, 38), (c, 42), (c - 6, 38)], DARK); eyes(g, c, 31, 4, '#ff60a0', 1)
    mirror(g, c, [(8, 24), (22, 6), (18, 24)], BONE, BONE)
    for s in (-1, 1): g.oval([c + s * 30 - 8, 52, c + s * 30 + 8, 68], BONE, BONE); eyes(g, c + s * 30, 59, 3, '#ff3060', 1)
    g.gem(c, 52, 5, '#ff4080', 8)
    save(g, 'caller')

def mirefang():
    g = canvas(37, True); skin = ramp('#1e4a48', '#68c8b0'); belly = ramp('#6a8a88', '#e0f8f0')
    mirror(g, B, [(40, 120), (86, 110), (90, 150), (74, 176), (86, 182), (44, 182)], skin, SILVER, .4)
    g.oval([B - 62, 66, B + 62, 178], skin, SILVER)
    g.oval([B - 38, 118, B + 38, 176], belly, SILVER)
    for s in (-1, 1):
        g.oval([B + s * 38 - 22, 46, B + s * 38 + 22, 90], skin, SILVER)
        g.gem(B + s * 38, 68, 11, '#ffe060', 6)
    g.poly([(B - 54, 104), (B, 116), (B + 54, 104), (B + 40, 132), (B, 142), (B - 40, 132)], DARK, SILVER)
    fangs(g, B, 108, (-42, -28, 28, 42), 24); fangs(g, B, 134, (-18, 0, 18), -14)
    for x, y in ((-22, 60), (0, 52), (22, 60), (-50, 100), (52, 102)): g.gem(B + x, y, 5, '#60ffe0', 3)
    save(g, 'Mirefang')

def bride():
    g = canvas(38, True); dress = ramp('#4a6a82', '#e8f8ff'); weed = ramp('#123a34', '#3a9a80')
    g.pair([(14, 40), (44, 60), (62, 150), (44, 132), (40, 170), (22, 110)], weed, SILVER, .9, c=B)
    g.tatters(dress, SILVER, 116, 44, n=9, low=188, c=B)
    g.poly([(B - 20, 72), (B + 20, 72), (B + 13, 110), (B + 30, 148), (B - 30, 148), (B - 13, 110)], dress, SILVER, .8)
    g.pair([(16, 78), (28, 76), (50, 108), (64, 130), (52, 132), (34, 104), (18, 94)], dress, SILVER, .5, c=B)
    g.oval([B - 18, 36, B + 18, 76], ramp('#6a8a9a', '#d8f0f0'), SILVER)
    mirror(g, B, [(4, 52), (13, 50), (12, 60), (5, 60)], DARK); eyes(g, B, 55, 8, '#80ffff', 2)
    g.line([(B - 5, 68), (B + 5, 68)], DARK, 2)
    g.pair([(8, 34), (22, 44), (26, 92), (18, 80), (16, 56)], weed, None, 1, c=B)
    g.poly([(B - 22, 36), (B - 18, 14), (B - 8, 28), (B, 6), (B + 8, 28), (B + 18, 14), (B + 22, 36)], SILVER, SILVER)
    for y in (24, 90): g.gem(B, y, 6, '#80f0ff', 10)
    for s in (-1, 1): g.gem(B + s * 60, 128, 7, '#80f0ff', 10)
    save(g, 'The Drowned Bride')

def hrimgar():
    g = canvas(39, True); ice = ramp('#2a5a8a', '#d8f8ff'); skin = ramp('#3a4a6a', '#a8c0e0')
    mirror(g, B, [(10, 130), (40, 130), (46, 182), (12, 182)], skin, SILVER)
    g.tatters(ramp('#16223a', '#4a6aa0'), SILVER, 116, 32, n=7, low=170, c=B)
    g.poly([(B - 46, 62), (B, 50), (B + 46, 62), (B + 30, 124), (B - 30, 124)], skin, SILVER, .4)
    mirror(g, B, [(40, 66), (66, 84), (74, 130), (76, 156), (52, 156), (46, 112), (32, 92)], skin, SILVER)
    mirror(g, B, [(24, 58), (62, 42), (80, 78), (58, 90), (34, 78)], ice, SILVER)
    mirror(g, B, [(38, 52), (52, 14), (56, 50)], ice, SILVER); mirror(g, B, [(58, 52), (82, 22), (74, 62)], ice, SILVER)
    g.gem(B, 92, 13, '#60e0ff', 16)
    g.poly([(B - 20, 30), (B, 20), (B + 20, 30), (B + 22, 54), (B, 66), (B - 22, 54)], skin, SILVER)
    eyes(g, B, 41, 9, '#a0ffff', 2)
    g.poly([(B - 18, 52), (B, 60), (B + 18, 52), (B + 12, 84), (B + 4, 72), (B, 96), (B - 4, 72), (B - 12, 84)], ice, SILVER)
    g.poly([(B - 20, 28), (B - 24, 4), (B - 10, 20), (B, 0), (B + 10, 20), (B + 24, 4), (B + 20, 28)], ice, SILVER)
    g.line([(B + 82, 60), (B + 74, 184)], WOOD, 7, SILVER)
    g.poly([(B + 56, 44), (B + 92, 30), (B + 92, 86), (B + 62, 72)], ice, SILVER)
    save(g, 'Hrimgar the Frost Tyrant')

def hollow():
    g = canvas(40, True); void = ramp('#0c0618', '#4a2a80')
    for s in (-1, 1):
        for tip in ((88, 40), (92, 100), (80, 160)): g.line([(B + s * 20, 90), (B + s * 60, tip[1] - 20), (B + s * tip[0], tip[1])], void, 8, GOLD)
    g.tatters(void, GOLD, 100, 52, n=11, low=196, c=B)
    g.poly([(B - 34, 54), (B + 34, 54), (B + 22, 130), (B - 22, 130)], void, GOLD, .9)
    mirror(g, B, [(22, 54), (58, 38), (72, 76), (50, 80)], void, GOLD)
    g.oval([B - 22, 16, B + 22, 60], DARK, GOLD)
    eyes(g, B, 36, 9, '#ffffff', 3)
    g.poly([(B - 30, 22), (B - 38, 0), (B - 18, 12), (B - 10, 0), (B, 10), (B + 10, 0), (B + 18, 12), (B + 38, 0), (B + 30, 22)], GOLD, GOLD)
    g.gem(B, 92, 16, '#b060ff', 24)
    for x, y in ((-46, 120), (46, 120), (-70, 60), (70, 60)): g.gem(B + x, y, 6, '#e0a0ff', 8)
    save(g, 'The Hollow King')

if __name__ == '__main__':
    for f in (charger, mender, caller, mirefang, bride, hrimgar, hollow): f()
    OUT.mkdir(exist_ok=True)
    for f in (imp, bat, brute, hexer, tick, knight, grubmaw, matron, vorlag, cinderjaw, regent, sythra): f()
