"""Renders Duskmarch's original 3D characters (signed distance fields) into src/assets.js.
Units are game pixels, origin between the feet, y up, +z toward the viewer. Run: python3 art/render_sprites.py"""
import base64, io, math, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

PITCH = math.radians(24)
D = np.array([0, -math.sin(PITCH), -math.cos(PITCH)], np.float32)
UP = np.array([0, math.cos(PITCH), -math.sin(PITCH)], np.float32)
RIGHT = np.array([1, 0, 0], np.float32)
V = lambda *a: np.array(a, np.float32)
norm = lambda v: v / (np.linalg.norm(v) + 1e-9)
KEY, FILL, BACK = norm(V(-.55, .75, .6)), norm(V(.8, .15, .45)), norm(V(.35, .45, -.85))

def col(h):
    return (V(*[int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255) ** 2.2

# ---------- primitives: (distance function, colour, material, bound centre, bound radius) ----------
def ball(c, r, color, mat='cloth'):
    c = V(*c)
    if np.isscalar(r):
        return (lambda p: np.sqrt(((p - c) ** 2).sum(1)) - r, col(color), mat, c, r)
    rad = V(*r)
    def f(p):
        q = p - c
        k0 = np.sqrt(((q / rad) ** 2).sum(1)); k1 = np.sqrt(((q / rad ** 2) ** 2).sum(1))
        return k0 * (k0 - 1) / (k1 + 1e-9)
    return (f, col(color), mat, c, float(rad.max()))

def limb(a, b, r1, r2, color, mat='cloth'):
    a, b = V(*a), V(*b); ab = b - a; L = float(ab @ ab) + 1e-9
    def f(p):
        q = p - a; t = np.clip(q @ ab / L, 0, 1)
        return np.sqrt(((q - t[:, None] * ab) ** 2).sum(1)) - (r1 + (r2 - r1) * t)
    return (f, col(color), mat, (a + b) / 2, math.sqrt(L) / 2 + max(r1, r2))

def box(c, h, color, mat='cloth', round=1.0, tilt=0.0):
    c, h = V(*c), V(*h); s, k = math.sin(tilt), math.cos(tilt)
    def f(p):
        q = p - c
        if tilt:
            q = np.stack([q[:, 0] * k + q[:, 1] * s, -q[:, 0] * s + q[:, 1] * k, q[:, 2]], 1)
        d = np.abs(q) - h + round
        return np.sqrt((np.maximum(d, 0) ** 2).sum(1)) + np.minimum(d.max(1), 0) - round
    return (f, col(color), mat, c, float(np.linalg.norm(h)) + 1)

# ---------- renderer ----------
def render(prims, w, h, scale=2.5, outline=True):
    ss = 2; W, H = int(w * scale) * ss, int(h * scale) * ss; px = 1 / (scale * ss)
    sx = (np.arange(W, dtype=np.float32) + .5) * px - w / 2
    sy = h * .72 - (np.arange(H, dtype=np.float32) + .5) * px
    X, Y = np.meshgrid(sx, sy)
    O = (X[..., None] * RIGHT + Y[..., None] * UP - D * 400).reshape(-1, 3)
    # only march rays that pass near some primitive
    t0 = np.full(len(O), 1e9, np.float32); t1 = np.zeros(len(O), np.float32)
    for _, _, _, c, r in prims:
        oc = c - O; b = oc @ D; d2 = (oc ** 2).sum(1) - b * b; m = d2 < (r + 1) ** 2
        half = np.sqrt(np.maximum((r + 1) ** 2 - d2, 0))
        t0 = np.where(m, np.minimum(t0, b - half), t0); t1 = np.where(m, np.maximum(t1, b + half), t1)
    idx = np.nonzero(t1 > 0)[0]; t = t0[idx].copy(); hit = np.full(len(O), -1.0, np.float32)

    def sdf(p, ids=False):
        best = np.full(len(p), 1e9, np.float32); which = np.zeros(len(p), np.int16) if ids else None
        for i, (f, _, _, c, r) in enumerate(prims):
            lower = np.sqrt(((p - c) ** 2).sum(1)) - r
            m = np.nonzero(lower < best)[0]
            if not len(m): continue
            d = f(p[m]); closer = d < best[m]; best[m[closer]] = d[closer]
            if ids: which[m[closer]] = i
        return (best, which) if ids else best

    for _ in range(90):
        if not len(idx): break
        d = sdf(O[idx] + t[:, None] * D)
        done = d < .06
        hit[idx[done]] = t[done]
        t = t + np.maximum(d * .85, .04)
        keep = ~done & (t < t1[idx])
        idx, t = idx[keep], t[keep]

    rgba = np.zeros((len(O), 4), np.float32)
    m = np.nonzero(hit > 0)[0]
    if len(m):
        p = O[m] + hit[m][:, None] * D
        _, ids = sdf(p, True)
        e = .25; n = np.zeros_like(p)
        for k in ((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)):
            k = V(*k); n += k * sdf(p + k * e)[:, None]
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        ao = np.ones(len(p), np.float32)
        for dist, wgt in ((1.5, .28), (4, .22), (9, .18)):
            ao -= wgt * np.clip(1 - sdf(p + n * dist) / dist, 0, 1)
        sh = np.ones(len(p), np.float32); q = p + n * .8; tt = np.full(len(p), .6, np.float32)
        for _ in range(16):
            d = sdf(q + tt[:, None] * KEY); sh = np.minimum(sh, np.clip(7 * d / tt, 0, 1)); tt += np.clip(d, 1, 8)
        albedo = np.stack([pr[1] for pr in prims])[ids]
        mats = np.array([pr[2] for pr in prims])[ids]
        # painterly grain so surfaces are not plastic-flat
        grain = 1 + .09 * np.sin(p[:, 0] * 1.3 + np.sin(p[:, 1] * .9) * 2) * np.sin(p[:, 1] * 1.1 + p[:, 2] * .8)
        albedo = albedo * grain[:, None]
        dif = np.clip(n @ KEY, 0, 1) * (.25 + .75 * sh)
        fill = np.clip(n @ FILL, 0, 1)
        rim = np.clip(n @ BACK, 0, 1) * (1 - np.clip(-(n @ D), 0, 1)) ** .7
        sky = .5 + .5 * n[:, 1]
        light = (dif[:, None] * V(2.0, 1.75, 1.45) + fill[:, None] * V(.16, .24, .45)
                 + (V(.10, .09, .14) + sky[:, None] * V(.22, .24, .32)) * ao[:, None])
        out = albedo * light + rim[:, None] * V(.45, .6, 1.0) * .75
        half = norm(KEY - D); spec = np.clip(n @ half, 0, 1)
        metal = mats == 'metal'
        refl = n[:, 1] * .5 + .5
        out[metal] = (albedo[metal] * (.25 + 1.1 * refl[metal][:, None] ** 2 + dif[metal][:, None] * .8)
                      + (spec[metal] ** 40)[:, None] * 2.2 * sh[metal][:, None] + rim[metal][:, None] * V(.5, .65, 1))
        gloss = mats == 'gloss'
        out[gloss] += (spec[gloss] ** 60)[:, None] * 1.5
        glow = mats == 'glow'
        face = np.clip(-(n @ D), 0, 1)
        out[glow] = albedo[glow] * 1.6 + (face[glow] ** 4)[:, None] * .6
        out = out / (1 + out * .22) * 1.18
        rgba[m, :3] = np.clip(out, 0, 1) ** (1 / 2.2); rgba[m, 3] = 1
    img = rgba.reshape(H, W, 4)
    # downsample with premultiplied alpha
    img[..., :3] *= img[..., 3:]
    img = img.reshape(H // ss, ss, W // ss, ss, 4).mean((1, 3))
    a = img[..., 3:]
    img[..., :3] = np.where(a > 0, img[..., :3] / np.maximum(a, 1e-4), 0)
    out = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), 'RGBA')
    if outline:
        edge = out.getchannel('A').filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.6))
        base = Image.new('RGBA', out.size, (16, 9, 22, 0)); base.putalpha(edge)
        out = Image.alpha_composite(base, out)
    # glow halos around emissive parts
    gm = np.zeros((len(O), 4), np.float32)
    if len(m) and glow.any():
        g = m[glow]; gm[g, :3] = rgba[g, :3]; gm[g, 3] = 1
        halo = Image.fromarray((gm.reshape(H, W, 4) * 255).astype(np.uint8), 'RGBA').resize(out.size, Image.BOX)
        halo = halo.filter(ImageFilter.GaussianBlur(scale * 2.6))
        ha = np.array(halo, np.float32); ha[..., :3] = ha[..., :3] / np.maximum(ha[..., 3:] / 255, .01); ha[..., 3] = np.minimum(ha[..., 3] * 1.5, 210)
        out = Image.alpha_composite(out, Image.fromarray(np.clip(ha, 0, 255).astype(np.uint8), 'RGBA'))
    return out

def yaw(prims, ang):
    """Turn a whole model so it faces right of camera."""
    s, k = math.sin(ang), math.cos(ang)
    M = V((k, 0, s), (0, 1, 0), (-s, 0, k)) if False else np.array([[k, 0, s], [0, 1, 0], [-s, 0, k]], np.float32)
    out = []
    for f, c0, mat, c, r in prims:
        out.append((lambda p, f=f: f(p @ M), c0, mat, M @ c, r))
    return out

SKIN, GOLD, STEEL, DARK, LEATHER, BONE = '#e0a27a', '#e8b23c', '#aab6cc', '#1c1424', '#6a4428', '#e8dfc4'
STEP = [(0, 0), (4, 3), (0, 0), (-4, 0)]

def legs(p, gap, hip, color, boot, r=4.2):
    out = []
    for side in (-1, 1):
        z, lift = STEP[p]; z *= side; lift = 3.5 if (p == 1 and side > 0) or (p == 3 and side < 0) else 0
        out += [limb((side * gap, hip, 0), (side * gap, 5 + lift, z), r, r * .85, color),
                ball((side * gap, 3.5 + lift, z + 2), (r * 1.15, 4, r * 1.6), boot, 'gloss')]
    return out

def eyes(y, d, z, color, r=1.9):
    return [ball((-d, y, z), r, color, 'glow'), ball((d, y, z), r, color, 'glow')]

def warrior(p, asc):
    main = '#d4672a' if asc else '#a32b2b'; trim = GOLD; bob = [0, 1.2, 0, 1.2][p]
    o = legs(p, 6, 16, '#3d3f52', LEATHER, 4.8)
    m = [box((0, 25, 0), (11, 10, 7), STEEL, 'metal', 5), box((0, 24, 5), (5, 10, 2.5), main, round=1.5),
         box((0, 16, 0), (11, 2.8, 7.8), LEATHER, round=2), ball((0, 16, 8), 3, trim, 'metal'),
         box((0, 23, -9), (13, 14, 1.8), '#5c1420' if not asc else '#7a1a2c', round=1.5),
         ball((0, 44, 0), 10, SKIN), ball((0, 39.5, 5), (7.5, 5.5, 6), '#8e3a1c'),
         ball((0, 49, -.5), (11, 8.5, 11), STEEL, 'metal'), box((0, 46.5, 9), (9, 1.6, 2), trim, 'metal'),
         box((0, 43, 10.5), (1.3, 4.5, 1.2), trim, 'metal')]
    m += [ball((-3.8, 43, 9), 1.4, DARK, 'gloss'), ball((3.8, 43, 9), 1.4, DARK, 'gloss')]
    horn = GOLD if asc else BONE
    for s in (-1, 1):
        m += [limb((s * 8, 51, 0), (s * 17, 55, 0), 3.4, 2.4, horn, 'gloss'), limb((s * 17, 55, 0), (s * 18, 64 if asc else 61, 1), 2.4, .5, horn, 'gloss'),
              ball((s * 15, 32, 0), (8.5, 7, 8.5), STEEL, 'metal'), ball((s * 15, 35.5, 0), (5.5, 4, 5.5), trim, 'metal'),
              limb((s * 16, 30, 0), (s * 18.5, 20, 4), 4, 3.4, SKIN), ball((s * 19, 18, 5), 4.2, LEATHER)]
    m += [limb((19, 12, 6), (21, 27, 7), 1.7, 1.7, LEATHER), box((20.5, 26, 7), (7, 1.6, 2), trim, 'metal'),
          box((22, 43, 7), (3.6, 16, 1.1), '#ffd9a0' if asc else '#d8e4f6', 'metal', .8, -.08),
          ball((23.4, 59, 7), (3, 5, 1), '#ffd9a0' if asc else '#d8e4f6', 'metal'),
          ball((-20, 22, 9), (9.5, 11, 3), '#7e889e', 'metal'), ball((-20, 22, 12), 3.4, trim, 'metal')]
    if asc: m += [box((22, 44, 8.6), (.9, 13, .5), '#ff8a2a', 'glow', .3, -.08)]
    return o + shift(m, bob)

def shift(prims, dy):
    d = V(0, dy, 0)
    return [(lambda p, f=f: f(p - d), c0, mat, c + d, r) for f, c0, mat, c, r in prims]

def mage(p, asc):
    main = '#6a3fb8' if asc else '#2356b8'; orb = '#ff9a2a' if asc else '#3fd8ff'; bob = [0, 1, 0, 1][p]; sway = [0, 2, 0, -2][p]
    o = legs(p, 4.5, 12, '#232c55', LEATHER, 3.6)
    m = [limb((sway * .6, 8, 0), (0, 30, 0), 13, 8, main), box((0, 19, 10), (2.6, 11, 1.2), GOLD, 'metal', 1),
         ball((sway * .6, 8, 0), (14, 3, 13), GOLD, 'metal'), ball((0, 20, 0), (11.4, 2.6, 11), LEATHER),
         ball((0, 40, 0), 9.5, SKIN), ball((0, 33, 6), (7.5, 6, 4.5), '#e9e6ee'), limb((0, 34, 7), (sway * .5, 22, 9), 4.5, .8, '#e9e6ee'),
         ball((0, 38, 9.5), 2.4, SKIN), ball((0, 47, 0), (18, 2.8, 16), main), ball((0, 49, 0), (10, 3, 9.5), GOLD, 'metal'),
         limb((0, 49, 0), (2, 62, -1), 9.4, 5, main), limb((2, 62, -1), (9, 70, -3), 5, 1.4, main), ball((0, 50.5, 9.5), 2.2, orb, 'glow'),
         ball((-3.6, 41, 8.6), 1.3, DARK, 'gloss'), ball((3.6, 41, 8.6), 1.3, DARK, 'gloss'),
         ball((-4, 44, 8.4), (3, 1.3, 1.5), '#e9e6ee'), ball((4, 44, 8.4), (3, 1.3, 1.5), '#e9e6ee')]
    for s in (-1, 1):
        m += [limb((s * 8, 30, 0), (s * 16, 20, 4), 4, 5.5, main), ball((s * 17, 18, 5), 3.4, SKIN), ball((s * 9, 31, 0), (5, 4, 6), GOLD, 'metal')]
    m += [limb((19, 2, 6), (19, 55, 6), 1.8, 1.8, '#7a4a24'), ball((19, 61, 6), 5.2, orb, 'glow')]
    for s in (-1, 1): m += [limb((19, 53, 6), (19 + s * 8, 60, 6), 1.8, 1.4, GOLD, 'metal'), limb((19 + s * 8, 60, 6), (19 + s * 4, 68, 6), 1.4, .4, GOLD, 'metal')]
    return o + shift(m, bob)

def warlock(p, asc):
    main = '#146a60' if asc else '#4a2378'; g = '#3fffd0' if asc else '#8cff2a'; sway = [0, 2, 0, -2][p]; bob = [0, 1, 0, 1][p]
    o = legs(p, 4.5, 12, '#1d1428', DARK, 3.6)
    m = [limb((sway * .6, 7, 0), (0, 31, 0), 12.5, 8.5, main), box((0, 20, 9.5), (3.5, 12, 1.2), '#1f1230', round=1),
         ball((0, 22, 11), 2.4, g, 'glow'), ball((0, 21, 0), (11.4, 2.4, 11), LEATHER), ball((0, 22, 11), (3.6, 3.6, 1.6), BONE),
         ball((0, 44, -2), (11.5, 12.5, 10), main), limb((0, 53, -2), (3, 62, -6), 6, 1, main), ball((0, 42, 4.5), (7.4, 8.4, 5.5), '#08050c')]
    m += eyes(43.5, 3.2, 9.6, g, 1.7)
    for s in (-1, 1):
        m += [ball((s * 13, 32, 0), (8, 5.5, 8), '#2c1b44', 'gloss'), ball((s * 13, 35, 4), (4.2, 4, 4), BONE),
              limb((s * 16, 35, 0), (s * 21, 45, -1), 2.4, .4, BONE, 'gloss'),
              limb((s * 9, 29, 0), (s * 17, 20, 4), 4, 5, main), ball((s * 18, 18, 5), 3.2, SKIN)]
    m += [limb((19, 2, 6), (19, 52, 6), 1.8, 1.8, '#3c2a1e'), ball((-19, 21, 8), 3.6, g, 'glow')]
    if asc:
        m += [limb((19, 50, 6), (19, 60, 6), 2.6, 2.6, BONE), ball((19, 57, 6), 3.6, g, 'glow'),
              limb((19, 60, 6), (4, 68, 4), 3.4, 2.2, '#bff8ea', 'metal'), limb((4, 68, 4), (-14, 62, 2), 2.2, 1.2, '#bff8ea', 'metal'), limb((-14, 62, 2), (-22, 48, 2), 1.2, .2, '#bff8ea', 'metal')]
    else:
        m += [ball((19, 58, 6), (6.5, 6.8, 6), BONE), box((19, 52.5, 8), (3.6, 2.4, 3), BONE, round=1), ball((16.6, 58.5, 11.4), 1.7, g, 'glow'), ball((21.4, 58.5, 11.4), 1.7, g, 'glow')]
    return o + shift(m, bob)

def imp(p):
    skin, dk = '#6f9c34', '#46661f'; bob = [0, 1.5, 0, 1.5][p]
    o = legs(p, 5, 11, dk, dk, 3.4)
    m = [ball((0, 18, 0), (9, 10, 8), skin), ball((0, 13, 0), (9.6, 4, 8.6), LEATHER), ball((0, 32, 2), (12, 10, 10.5), skin),
         ball((0, 27, 10), (6, 2.6, 3), '#2a0f14'), ball((0, 31, 12), 2.6, skin), ball((0, 38, 6), (9, 2.4, 5), dk)]
    m += eyes(34, 4.6, 11.4, '#ffd21f', 2.2)
    for s in (-1, 1):
        m += [limb((s * 10, 33, 0), (s * 24, 41, -2), 4, .4, skin), limb((s * 5, 40, 2), (s * 8, 48, 0), 2, .3, BONE, 'gloss'),
              limb((s * 8, 22, 0), (s * 15, 13, 5), 3, 2.6, skin), ball((s * 15.5, 12, 6), 3.4, skin), limb((s * 2.5, 28, 12), (s * 3, 24.5, 12.5), 1.1, .2, BONE, 'gloss')]
    return o + shift(m, bob)

def bat(p):
    fur, mem = '#4c3a74', '#7a4f8f'; f = [12, 1, -9, 1][p]; bob = [0, 2, 3, 2][p]
    m = [ball((0, 24, 0), (9, 10, 8), fur), ball((0, 30, 5), (7, 6, 6), fur), ball((0, 27, 10), (3.4, 2.6, 2.4), '#a2748f'),
         limb((-2, 25.5, 11), (-2, 21, 11.5), 1, .2, BONE, 'gloss'), limb((2, 25.5, 11), (2, 21, 11.5), 1, .2, BONE, 'gloss')]
    m += eyes(32, 3.2, 10, '#ff3a3a', 1.7)
    for s in (-1, 1):
        elbow = (s * 17, 32 + f * .6, -1); tip = (s * 31, 28 + f, -2)
        m += [limb((s * 4, 35, 3), (s * 10, 44, 1), 3.2, .3, fur), limb((s * 6, 28, 0), elbow, 2.2, 1.6, fur), limb(elbow, tip, 1.6, .5, fur)]
        for a, r in (((s * 12, 24 + f * .35, -1), 7), ((s * 19, 25 + f * .65, -1.5), 7), ((s * 25, 25 + f * .85, -2), 4.5)):
            m.append(ball(a, (r, r * .95, 1.1), mem))
    return shift(m, bob)

def brute(p):
    skin, dk = '#a0714a', '#6e4a30'; bob = [0, 1.6, 0, 1.6][p]; sw = [0, 4, 0, -4][p]
    o = legs(p, 9, 14, dk, dk, 6.5)
    m = [ball((0, 28, -1), (19, 17, 13), skin), ball((0, 22, 7), (11, 10, 8), '#bd9168'), ball((0, 14, 0), (15, 4.5, 11), '#40291a'),
         ball((0, 44, 8), (10, 9, 9), skin), ball((0, 40, 15), (6.5, 3.5, 4), '#3a1a16'), ball((0, 49, 13), (9, 2.6, 4), dk)]
    m += eyes(46, 3.8, 16.4, '#ff8a1f', 1.7)
    for s in (-1, 1):
        m += [limb((s * 4, 39, 17.5), (s * 5.5, 46, 18.5), 1.8, .4, BONE, 'gloss'), ball((s * 19, 38, -1), (10, 9, 10), skin),
              limb((s * 22, 36, 0), (s * 26, 20, 5 + s * sw), 7, 6, skin), ball((s * 27, 16, 7 + s * sw), 8.5, dk),
              limb((s * 15, 45, -2), (s * 23, 56, -3), 4, .5, BONE, 'gloss')]
    return o + shift(m, bob)

def hexer(p):
    robe = '#1d6a6c'; sway = [0, 2, 0, -2][p]; bob = [0, 1.5, 2, 1.5][p]
    m = [limb((sway, 5, 0), (0, 28, 0), 11.5, 7, robe), ball((0, 18, 0), (10, 2.2, 10), GOLD, 'metal'),
         ball((0, 38, 2), (9, 10, 8.5), BONE), ball((-3.4, 39, 9), 2.6, DARK), ball((3.4, 39, 9), 2.6, DARK), box((0, 30.5, 7), (4.5, 2.4, 3), BONE, round=1),
         limb((0, 46, 0), (0, 63, -2), 7, .6, '#9c2a48'), ball((0, 46, 0), (11, 3, 10.5), '#9c2a48')]
    m += eyes(39, 3.4, 10.4, '#3fffd0', 1.5)
    for s in (-1, 1): m += [limb((s * 7, 27, 0), (s * 14, 19, 5), 3.4, 4.2, robe), ball((s * 15, 17, 6), 2.6, BONE)]
    m += [limb((16, 2, 6), (16, 44, 6), 1.6, 1.6, '#6b4a2a'), ball((16, 50, 6), 4.8, '#3fffd0', 'glow'), ball((16, 45, 6), (3.5, 2, 3.5), GOLD, 'metal')]
    return shift(m, bob)

def tick(p):
    shell, dk = '#b8431c', '#4a1e14'
    m = [ball((0, 15, -2), (13, 11, 13), shell, 'gloss'), ball((0, 20, -3), (7, 7, 7), '#ffb01f', 'glow'), ball((0, 13, 11), (7.5, 6, 6), dk, 'gloss'),
         box((0, 22, -2), (1, 6, 12), dk, round=.8)]
    m += eyes(15.5, 3.2, 16.4, '#fff2a0', 1.7)
    for s in (-1, 1):
        m.append(limb((s * 3, 10, 15), (s * 1.5, 5, 19), 1.8, .3, BONE, 'gloss'))
        for i in range(3):
            lift = 3 if (i + p) % 2 else 0; z = 8 - i * 9
            knee = (s * 18, 19 + lift, z + 2); m += [limb((s * 9, 13, z), knee, 2.4, 2, dk, 'gloss'), limb(knee, (s * 22, 1.5 + lift, z + 4), 2, .6, dk, 'gloss')]
    return m

def knight(p):
    steel, dark = '#5c6880', '#353c50'; bob = [0, 1.2, 0, 1.2][p]
    o = legs(p, 6.5, 17, dark, dark, 4.8)
    m = [box((0, 27, 0), (11.5, 11, 7.5), steel, 'metal', 5), box((0, 16, 6), (5.5, 9, 1.6), '#4a1f5c', round=1), box((0, 24, -9), (12, 16, 1.6), '#33143f', round=1.4),
         box((0, 46, 0), (9.5, 10.5, 9.5), steel, 'metal', 7), box((0, 48, 9), (7, 1.5, 1.2), DARK), box((0, 43, 9), (1.4, 5, 1.2), DARK),
         limb((0, 56, -2), (0, 61, -8), 3.5, 1, '#7a2fa0')]
    m += eyes(48, 3.4, 10, '#5fd0ff', 1.3)
    for s in (-1, 1):
        m += [ball((s * 14.5, 35, 0), (8.5, 7, 8.5), steel, 'metal'), limb((s * 16, 33, 0), (s * 18, 22, 5), 4, 3.6, dark, 'metal'), ball((s * 18.5, 20, 6), 4.4, dark, 'metal')]
    m += [limb((19, 14, 8), (19, 24, 8), 1.6, 1.6, LEATHER), box((19, 25, 8), (6, 1.5, 2), '#353c50', 'metal'), box((19, 42, 8), (3, 16, 1), '#b8c4da', 'metal', .7),
          ball((-19, 24, 10), (9, 12.5, 2.8), dark, 'metal'), ball((-19, 25, 12.6), 3, '#b040ff', 'glow')]
    return o + shift(m, bob)

def grubmaw(p):
    skin, dk = '#6a8f2c', '#3d5a18'; bob = [0, 2, 0, 2][p]; sw = [0, 4, 0, -4][p]
    o = legs(p, 20, 18, dk, dk, 11)
    m = [ball((0, 44, 0), (44, 38, 30), skin), ball((0, 38, 16), (31, 28, 18), '#b5bd6a'),
         ball((0, 52, 30), (24, 13, 8), '#2a0a10'), ball((0, 44, 34), (13, 4, 4), '#c9485a', 'gloss'), ball((0, 14, 4), (33, 7, 24), '#3a2418')]
    for x in (-17, -10, -3, 4, 11, 18):
        m += [limb((x, 63, 34), (x, 56, 37), 2.6, .3, BONE, 'gloss'), limb((x - 1, 41, 35), (x - 1, 47, 38), 2.2, .3, BONE, 'gloss')]
    for x, y, r in ((-13, 82, 7), (2, 86, 9), (17, 80, 6)):
        m += [limb((x * .7, 70, 6), (x, y, 10), 3, 2.4, skin), ball((x, y, 11), r * .75, BONE, 'gloss'), ball((x, y, 11 + r * .65), r * .3, '#ff9a1f', 'glow')]
    for x, y, z in ((-36, 58, 8), (34, 66, 4), (-26, 74, -6), (38, 40, 10), (-40, 34, 8)):
        m.append(ball((x, y, z), 5.5, '#c9d85a', 'gloss'))
    for s in (-1, 1):
        m += [limb((s * 38, 46, 4), (s * 52, 22, 14 + s * sw), 10, 8, skin), ball((s * 54, 17, 16 + s * sw), 10, dk)]
    return o + shift(m, bob)

def matron(p):
    robe, pale = '#4a2066', '#d9d2ee'; bob = [0, 3, 5, 3][p]; sway = [0, 4, 0, -4][p]
    m = [limb((sway, 14, -2), (0, 62, 0), 31, 12, robe), ball((sway, 13, -2), (33, 5, 27), '#2a1040'),
         limb((0, 30, 24), (0, 58, 12), 5, 3, '#a070d0', 'metal'), ball((0, 62, 12), 6.5, '#e070ff', 'glow'),
         ball((0, 66, 0), (19, 9, 13), '#2c1245', 'gloss'), ball((0, 86, 4), (13, 16, 12), pale), ball((0, 78, 14), (6, 2.6, 3), '#3a0a28'),
         ball((0, 97, 0), (16, 9, 13), '#1c0c2c')]
    m += eyes(89, 5, 15.4, '#ff4ad8', 2.6)
    for x, h in ((-20, 112), (-11, 124), (0, 131), (11, 124), (20, 112)):
        m += [limb((x * .5, 100, -2), (x, h, -4), 3.2, .4, '#c8b8f0', 'metal')]
    m.append(ball((0, 103, 11), 3.4, '#e070ff', 'glow'))
    for s in (-1, 1):
        m += [limb((s * 22, 68, -6), (s * 34, 100, -10), 6, .6, '#2c1245', 'gloss'),
              limb((s * 16, 64, 2), (s * 38, 52, 8), 6, 4, robe), limb((s * 38, 52, 8), (s * 48, 66 + s * sway, 14), 3.4, 2.4, pale),
              ball((s * 51, 76 + s * sway, 16), 6.5, '#e070ff', 'glow')]
        for k in (-1, 0, 1):
            m.append(limb((s * 48, 66 + s * sway, 14), (s * (52 + k * 5), 72 + s * sway - abs(k) * 2, 18), 1.6, .3, pale))
    for k, x in enumerate((-22, -8, 9, 23)):
        m.append(limb((x + sway, 14, 12), (x + sway * 2, 1 + (k + p) % 2 * 3, 22), 4, .4, '#2a1040'))
    return shift(m, bob)

def boss(p, i):
    if i == 0: return grubmaw(p)
    if i == 1: return matron(p)
    skin, dk, belly = [('#5f8a2c', '#3a551a', '#a9b866'), ('#8a5cb0', '#4d2f68', '#c9a8d8'), ('#9e2230', '#4e1018', '#d06a4a')][i]
    eye = ['#ffd21f', '#e070ff', '#ffb01f'][i]; bob = [0, 2, 0, 2][p]; sw = [0, 5, 0, -5][p]
    o = legs(p, 18, 24, dk, dk, 11)
    m = [ball((0, 47, -2), (34, 30, 24), skin), ball((0, 39, 13), (21, 20, 13), belly), ball((0, 23, 0), (28, 8, 20), '#33201a'), ball((0, 25, 19), 6, GOLD, 'metal'),
         ball((0, 78, 10), (21, 18, 17), skin), ball((0, 69, 24), (14, 8, 8), '#230a10'), ball((0, 87, 22), (19, 4.5, 8), dk), ball((0, 79, 27), (5, 4, 4), skin)]
    m += eyes(82.5, 8.4, 26.2, eye, 3.4)
    for x in (-9, -3, 3, 9):
        m.append(limb((x, 74, 29), (x, 68.5, 30.5), 2, .2, BONE, 'gloss'))
    for s in (-1, 1):
        m += [limb((s * 10, 65, 29), (s * 13, 75, 31), 2.8, .5, BONE, 'gloss'),
              ball((s * 36, 63, -2), (17, 15, 16), '#3f3450', 'metal'), limb((s * 40, 72, -2), (s * 50, 90, -4), 5, .6, BONE, 'gloss'),
              limb((s * 40, 55, 0), (s * 49, 33, 8 + s * sw), 12, 10, skin), ball((s * 50, 26, 11 + s * sw), 13, dk),
              limb((s * 16, 90, 7), (s * 34, 97, 5), 7, 5, BONE, 'gloss'), limb((s * 34, 97, 5), (s * 40, 115, 8), 5, .6, BONE, 'gloss')]
        for k in (-1, 0, 1):
            m.append(limb((s * 50 + k * 7, 20, 18 + s * sw), (s * 50 + k * 8, 11, 24 + s * sw), 2.6, .3, BONE, 'gloss'))
    if i == 1:
        m += [ball((0, 47, 25), 8, '#e070ff', 'glow')]
        for x in (-14, 0, 14): m.append(limb((x, 93, 4), (x * 1.5, 110, -2), 4, .5, '#d8c8f0', 'gloss'))
    if i == 2:
        m += [ball((0, 95, 8), (15, 4, 14), GOLD, 'metal'), ball((0, 50, 25.5), 5, '#ff3a1f', 'glow')]
        for x, h in ((-12, 107), (-6, 103), (0, 114), (6, 103), (12, 107)):
            m.append(limb((x, 96, 14), (x * 1.1, h, 12), 3.2, .4, GOLD, 'metal'))
    for s in (-1, 1):   # wings
        root = (s * 24, 72, -18)
        tips = [(s * 74, 112, -26), (s * 82, 80, -28), (s * 68, 50, -26)]
        for tip in tips:
            m.append(limb(root, tip, 4, .8, '#3a0c14'))
            for k in (.45, .65, .84):
                c = tuple(root[j] + (tip[j] - root[j]) * k - (1.5 if j == 2 else 0) for j in range(3))
                m.append(ball(c, (11 * (1.15 - k * .6), 13 * (1.15 - k * .6), 1.4), '#7a1a26'))
    return o + shift(m, bob)

def tree():
    o = [limb((0, 0, 0), (1, 36, 0), 7, 4.5, '#4a3020'), limb((0, 4, 0), (-10, 0, 4), 3, 1, '#4a3020'), limb((0, 4, 0), (10, 0, 5), 3, 1, '#4a3020')]
    rng = np.random.default_rng(3)
    for c, r in (((0, 62, 0), 20), ((-18, 47, 2), 15), ((18, 49, 0), 15), ((0, 45, 9), 14)):
        o.append(ball(c, r * .85, '#1f4d38'))
        for _ in range(16):
            v = norm(rng.normal(size=3)); o.append(ball(tuple(np.array(c) + v * r * .82), r * .3, ['#2c6a45', '#377a44', '#25583f'][rng.integers(3)]))
    return o

def props():
    rock = [ball((-6, 8, 0), (17, 13, 13), '#6d707e'), ball((12, 6, 5), (12, 9, 10), '#565966'), box((-9, 14, 2), (8, 7, 8), '#7b7e8c', round=3, tilt=.5), ball((-10, 21, 2), (9, 3, 8), '#3f7a3a')]
    ruin = [box((0, 4, 0), (16, 4, 13), '#807c90'), box((0, 27, 0), (9, 22, 8), '#6f6b80', round=2), box((2, 51, 0), (8, 4, 8), '#6f6b80', round=2, tilt=.45),
            box((0, 12, 8.6), (9.5, 2, 1), '#928ea4'), ball((0, 31, 8.4), (2.6, 4, 1.4), '#5fd8ff', 'glow'), ball((-15, 4, 12), (6, 4, 5), '#6f6b80')]
    shroom = []
    for x, s, z in ((-10, 1, 0), (6, 1.5, 4), (17, .8, -2)):
        shroom += [limb((x, 0, z), (x, 9 * s, z), 2.8 * s, 2 * s, BONE), ball((x, 10 * s, z), (8 * s, 4.6 * s, 8 * s), '#1f8f8c', 'gloss'), ball((x, 8.6 * s, z), (6 * s, 1.6 * s, 6 * s), '#5fffe0', 'glow')]
    brazier = [limb((0, 2, 0), (0, 27, 0), 3, 2.4, '#3a3d4c', 'metal'), ball((0, 2, 0), (10, 3, 10), '#4b4e60', 'metal'), ball((0, 31, 0), (11, 6, 11), '#5a5d70', 'metal'),
               ball((0, 37, 0), (7, 5, 7), '#ff6a10', 'glow'), limb((0, 39, 0), (2, 51, 0), 5, .4, '#ff9a20', 'glow'), limb((-4, 38, 2), (-6, 46, 2), 3, .3, '#ffb830', 'glow')]
    grave = [box((0, 13, 0), (11, 13, 4), '#85889a', round=2), ball((0, 26, 0), (11, 7, 4), '#85889a'), box((0, 22, 4.4), (1.4, 7, .8), '#3a3c4a', round=.4),
             box((0, 24, 4.4), (5, 1.4, .8), '#3a3c4a', round=.4), ball((0, 1, 8), (14, 3, 9), '#4a3a28'), ball((9, 3, 9), (5, 3, 4), '#3f7a3a')]
    return [tree(), rock, ruin, shroom, brazier, grave]

def adventurer(p, main, trim, dark, head, gear, robe=False, metal=False):
    """Shared body for the later classes; head and gear make each one distinct."""
    bob = [0, 1.2, 0, 1.2][p]; sway = [0, 2, 0, -2][p]; mat = 'metal' if metal else 'cloth'
    o = legs(p, 5, 15, dark, LEATHER, 4)
    m = [box((0, 26, 0), (10, 10, 6.5), main, mat, 5), box((0, 16.5, 0), (10, 2.4, 7), LEATHER, round=2), ball((0, 16.5, 7.4), 2.6, trim, 'metal'),
         box((sway * .4, 23, -8.5), (11, 14, 1.6), dark, round=1.4), ball((0, 43, 0), 9.4, SKIN),
         ball((-3.4, 43, 8.6), 1.4, DARK, 'gloss'), ball((3.4, 43, 8.6), 1.4, DARK, 'gloss')]
    if robe: m.append(limb((sway * .6, 7, 0), (0, 22, 0), 12, 8.5, main))
    for s in (-1, 1):
        m += [ball((s * 12.5, 33, 0), (6.5, 5.5, 6.5), trim, 'metal'), limb((s * 13, 31, 0), (s * 17, 20, 4), 3.8, 3.2, main, mat), ball((s * 17.5, 18, 5), 3.5, SKIN)]
    return o + shift(m + head + gear, bob)

def paladin(p):
    head = [ball((0, 49, -1), (10.8, 8, 10.6), '#d9c27a', 'metal'), box((0, 55, 0), (1.6, 6, 8), '#fff1b0', 'metal'), ball((0, 39, 6), (7, 4.5, 4.5), '#c98a3a')]
    gear = [limb((19, 8, 6), (19, 38, 6), 1.8, 1.8, LEATHER), box((19, 43, 6), (9, 6, 5), '#f0d070', 'metal', 2), ball((19, 43, 11.5), 2.4, '#fff3a0', 'glow'),
            box((-19, 23, 10), (8.5, 12, 2), '#e8e4f0', 'metal', 2), box((-19, 24, 12.4), (1.6, 8, .6), GOLD, 'metal', .4), box((-19, 26, 12.4), (5.5, 1.6, .6), GOLD, 'metal', .4)]
    return adventurer(p, '#c9ced9', GOLD, '#5a4a70', head, gear, metal=True)

def hunter(p):
    head = [ball((0, 49, -2), (11, 8.5, 11), '#3f6a2c'), limb((0, 54, -4), (-2, 60, -12), 5, .6, '#3f6a2c'), ball((0, 39, 5), (6.5, 4, 5), '#5a3a1e')]
    gear = [limb((19, 20, 6), (24, 34, 6), 1.6, 1.4, '#a06a2a'), limb((24, 34, 6), (17, 50, 6), 1.4, .8, '#a06a2a'), limb((19, 20, 6), (24, 8, 6), 1.6, .8, '#a06a2a'),
            limb((17, 50, 6), (24, 8, 6), .5, .5, '#e8e4d0'), limb((-9, 24, -8), (-14, 44, -8), 4, 4, LEATHER), ball((-14.5, 47, -8), 3, '#d84a3a')]
    return adventurer(p, '#4f7f34', '#a8823a', '#33452a', head, gear)

def rogue(p):
    head = [ball((0, 48, -1.5), (11.2, 10, 10.6), '#3a3e52'), limb((0, 54, -3), (1, 58, -10), 5, .8, '#3a3e52'), ball((0, 39.5, 5), (8, 4.4, 5.6), '#7a2838')]
    gear = []
    for s in (-1, 1):
        gear += [limb((s * 18, 19, 7), (s * 21, 22, 8), 1.5, 1.5, LEATHER), limb((s * 21, 22, 8), (s * 27, 36, 8), 2.6, .3, '#d8e4f6', 'metal')]
    return adventurer(p, '#454a62', '#8a90a8', '#262838', head, gear)

def priest(p):
    head = [ball((0, 48, -2), (11.4, 10, 10.4), '#f0ece0'), ball((0, 57, 0), (10, 1.5, 10), GOLD, 'metal'), ball((0, 63, -2), 2.4, '#fff3a0', 'glow')]
    gear = [box((0, 20, 10), (3, 13, 1.4), GOLD, 'metal', 1), limb((19, 3, 6), (19, 52, 6), 1.6, 1.6, '#c9b26a', 'metal'), ball((19, 58, 6), 4.4, '#fff3a0', 'glow'),
            box((19, 58, 6), (8, 1.1, 1.1), GOLD, 'metal', .5), box((19, 58, 6), (1.1, 8, 1.1), GOLD, 'metal', .5)]
    return adventurer(p, '#e6e2ee', GOLD, '#8a7ab0', head, gear, robe=True)

def shaman(p):
    head = [ball((0, 50, -1), (10.5, 6, 10), '#6a4a30'), limb((-7, 52, 0), (-16, 62, -1), 3, .5, BONE, 'gloss'), limb((7, 52, 0), (16, 62, -1), 3, .5, BONE, 'gloss'),
            ball((0, 39, 5.5), (7, 5, 4.5), '#d8d4c8'), ball((0, 51, 9), 2.4, '#5ff0ff', 'glow')]
    gear = [limb((19, 3, 6), (19, 50, 6), 2, 2, '#6a4424'), ball((19, 54, 6), (5, 6, 5), '#8a6a44'), ball((19, 54, 10.6), 2, '#5ff0ff', 'glow'),
            limb((19, 60, 6), (24, 68, 6), 1.6, .4, '#d84a3a'), ball((-19, 20, 8), 4, '#5ff0ff', 'glow'), ball((0, 24, 7), 2.8, BONE)]
    return adventurer(p, '#2c7488', '#b08a4a', '#27404a', head, gear)

def druid(p):
    head = [ball((0, 49, -2), (10.8, 7.5, 10.4), '#5a7a2a'), ball((0, 39, 5.5), (8, 6, 5), '#7a4a22')]
    for s in (-1, 1):
        head += [limb((s * 6, 52, 0), (s * 14, 62, -2), 2.4, 1.6, '#c9b48a'), limb((s * 14, 62, -2), (s * 13, 70, -2), 1.5, .4, '#c9b48a'), limb((s * 12, 59, -1), (s * 21, 62, -2), 1.4, .3, '#c9b48a')]
    gear = [limb((19, 3, 6), (18, 30, 6), 2.2, 1.8, '#5a3c20'), limb((18, 30, 6), (20, 52, 6), 1.8, 1.6, '#5a3c20'), ball((20, 56, 6), 5, '#6fd04a'), ball((20, 56, 10.4), 2.2, '#c8ff8a', 'glow')]
    return adventurer(p, '#9a5f28', '#6a8a3a', '#4a3a22', head, gear, robe=True)

def wolf(p):
    fur, dk = '#6d6f84', '#3f4052'; s = [0, 5, 0, -5][p]; bob = [0, 1.5, 0, 1.5][p]
    m = [limb((-10, 17, 0), (7, 19, 0), 8.5, 10, fur), ball((13, 28, 2), (8, 7.5, 8), fur), limb((15, 27, 6), (24, 24, 11), 4.2, 2.6, dk), ball((25, 24, 12), 2, DARK),
         limb((-12, 20, -2), (-25, 28, -4), 4.5, 1.2, dk), ball((14, 29, 9), 1.5, '#ffd21f', 'glow'), ball((18.5, 30, 6), 1.5, '#ffd21f', 'glow')]
    for x in (8, 16): m.append(limb((x, 33, 1), (x - 1, 41, 0), 3, .3, dk))
    for x, z, ph in ((-10, -5, 1), (-8, 6, -1), (7, -5, -1), (9, 6, 1)):
        m.append(limb((x, 14, z), (x + s * ph * .7, 2, z + 1), 3.4, 2.4, dk))
    return shift(m, bob)

def totem(p):
    wood, dk = '#8a5a30', '#4a2e18'; g = '#ffd040' if p % 2 else '#ffb020'
    m = [box((0, 12, 0), (8, 12, 7), wood, round=3), box((0, 33, 0), (9, 9, 8), dk, round=3), box((0, 50, 0), (7, 8, 6.5), wood, round=3), ball((0, 63, 0), 5, g, 'glow'),
         box((0, 42, 0), (14, 2, 3), '#d84a3a', round=1), ball((-3.4, 35, 8), 2, g, 'glow'), ball((3.4, 35, 8), 2, g, 'glow'), box((0, 28.5, 8), (4.5, 1.4, 1), BONE, round=.6),
         ball((-3, 15, 7), 1.6, DARK), ball((3, 15, 7), 1.6, DARK)]
    return m

def treant(p):
    bark, leaf = '#6a4528', '#2f7a44'; sw = [0, 3, 0, -3][p]
    m = [limb((0, 3, 0), (0, 36, 0), 9, 7, bark), ball((0, 52, -2), (17, 13, 13), leaf), ball((-12, 46, 2), 9, '#3f8f4a'), ball((12, 48, 0), 10, '#3f8f4a'),
         ball((-3.4, 30, 8), 2, '#c8ff6a', 'glow'), ball((3.4, 30, 8), 2, '#c8ff6a', 'glow')]
    for s in (-1, 1):
        m += [limb((s * 6, 30, 0), (s * 20, 18 + s * sw, 6), 3.6, 4.4, bark), limb((s * 5, 6, 2), (s * 15, 1, 8), 4, 1.5, bark)]
    return m

HEROES = {'warrior': warrior, 'mage': mage, 'warlock': warlock}
NEW = {'paladin': paladin, 'hunter': hunter, 'rogue': rogue, 'priest': priest, 'shaman': shaman, 'druid': druid}
PETS = {'wolf': wolf, 'totem': totem, 'treant': treant}
FOES = {'imp': imp, 'bat': bat, 'brute': brute, 'hexer': hexer, 'tick': tick, 'knight': knight}
BOSS_NAMES = ['Grubmaw the Hungry', 'The Pale Matron', 'Vorlag, Lord of Dusk']

def jobs():
    for k in HEROES:
        for asc in (0, 1):
            for p in range(4): yield (k + ('+' if asc else ''), p, 'hero', k, asc, 80, 104, 2.6)
    for k in NEW:
        for p in range(4): yield (k, p, 'new', k, 0, 80, 104, 2.6)
    for k in PETS:
        for p in range(4): yield (k, p, 'pet', k, 0, 72, 90, 2.4)
    for k in FOES:
        for p in range(4): yield (k, p, 'foe', k, 0, 72, 90, 2.4)
    for i, n in enumerate(BOSS_NAMES):
        for p in range(4): yield (n, p, 'boss', i, 0, 140, 170, 2.2)
    for i in range(6): yield ('props', i, 'prop', i, 0, 100, 124, 2.4)

def noise(n, cutoff, seed):
    f = np.fft.fftfreq(n) * n
    r = np.sqrt(f[None, :] ** 2 + f[:, None] ** 2)
    a = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(n, n))) * np.exp(-(r / cutoff) ** 2)).real
    return (a - a.mean()) / a.std()

def ground(n=640):
    """Seamless meadow: everything wraps, lit from the upper left."""
    rng = np.random.default_rng(11)
    mix = lambda a, b, k: a + (b - a) * np.clip(k, 0, 1)[..., None]
    img = np.zeros((n, n, 3)) + (44, 66, 42)
    img = mix(img, np.array((66, 90, 46)), noise(n, 7, 1) * .5)
    img = mix(img, np.array((29, 46, 40)), noise(n, 5, 2) * .5)
    dirt = noise(n, 6, 3) + noise(n, 24, 4) * .35
    img = mix(img, np.array((94, 76, 55)), (dirt - .95) * 1.6)
    height = noise(n, 40, 5) + noise(n, 140, 6) * .5
    img *= (1 + np.clip(height - np.roll(height, (3, 3), (0, 1)), -2, 2) * .075)[..., None]
    yy, xx = np.mgrid[0:n, 0:n]
    def stamp(x, y, rx, ry, color, alpha=1.0):
        R = int(max(rx, ry)) + 2
        ix = (np.arange(-R, R + 1) + int(x)) % n; iy = (np.arange(-R, R + 1) + int(y)) % n
        dx, dy = np.meshgrid(np.arange(-R, R + 1), np.arange(-R, R + 1))
        k = np.clip(1.4 - np.sqrt((dx / rx) ** 2 + (dy / ry) ** 2) * 1.4 + .4, 0, 1) * alpha
        img[np.ix_(iy, ix)] = mix(img[np.ix_(iy, ix)], np.array(color), k)
    for _ in range(700):
        x, y = rng.integers(0, n, 2)
        if dirt[y, x] > 1.2: continue
        g = [(70, 100, 48), (82, 112, 52), (58, 88, 48), (92, 116, 58)][rng.integers(4)]
        stamp(x + 2, y + 2, 5, 2.5, (18, 28, 20), .45)
        for lean in (-3, 0, 3):
            for s in range(7):
                stamp(x + lean * s / 6, y - s, 1.2, 1.2, tuple(c * (.7 + s * .07) for c in g))
    for _ in range(90):
        x, y = rng.integers(0, n, 2); r = rng.uniform(2.5, 7)
        stamp(x + 2, y + 3, r * 1.2, r * .8, (16, 20, 20), .6)
        stamp(x, y, r, r * .72, (104, 108, 104)); stamp(x - r * .25, y - r * .22, r * .55, r * .35, (156, 160, 150), .85)
    for _ in range(45):
        x, y = rng.integers(0, n, 2); c = [(236, 214, 100), (214, 130, 200), (225, 232, 240)][rng.integers(3)]
        for dx, dy in ((0, 0), (6, 3), (1, 7)): stamp(x + dx, y + dy, 2, 2, c)
    buf = io.BytesIO(); Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(buf, 'WEBP', quality=84, method=5)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()

def run(job):
    key, p, kind, ident, asc, w, h, scale = job
    turn = math.radians(24)
    if kind == 'hero': prims = yaw(HEROES[ident](p, asc), turn)
    elif kind == 'new': prims = yaw(NEW[ident](p), turn)
    elif kind == 'pet': prims = yaw(PETS[ident](p), turn if ident == 'wolf' else .15)
    elif kind == 'foe': prims = yaw(FOES[ident](p), turn if ident != 'bat' else .12)
    elif kind == 'boss': prims = yaw(boss(p, ident), math.radians(18))
    else: prims = props()[ident]
    img = render(prims, w, h, scale)
    buf = io.BytesIO(); img.save(buf, 'WEBP', quality=90, method=5)
    return key, p, 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()

if __name__ == '__main__':
    import json
    todo = [j for j in jobs() if len(sys.argv) < 2 or (j[1] == 0 or j[0] == 'props')]
    with Pool() as pool: results = pool.map(run, todo, chunksize=1)
    art = {}
    for key, p, uri in results: art.setdefault(key, {})[p] = uri
    art = {k: [v[i] for i in sorted(v)] for k, v in art.items()}
    art['ground'] = [ground()]
    if len(sys.argv) < 2:
        from pixel import finish
        art = finish(art, BOSS_NAMES)
    root = Path(__file__).resolve().parent.parent
    if len(sys.argv) > 1:   # preview sheet of first frames
        sheet = Image.new('RGBA', (1500, 1500), (52, 70, 47, 255)); x = y = rowh = 0
        for key, frames in art.items():
            for uri in (frames if key == 'props' else frames[:1]):
                im = Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGBA')
                if x + im.width > sheet.width: x, y, rowh = 0, y + rowh, 0
                sheet.alpha_composite(im, (x, y)); x += im.width; rowh = max(rowh, im.height)
        sheet.crop((0, 0, 1500, y + rowh)).save(root / 'preview.png')
    else:
        (root / 'src' / 'assets.js').write_text('const ART=' + json.dumps(art) + ';\n')
        print('assets', (root / 'src' / 'assets.js').stat().st_size)
