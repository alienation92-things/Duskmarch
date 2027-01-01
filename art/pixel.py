"""Unifies the art as pixel art. The three base heroes come from art/custom/*.png (originals are
never modified); holes are filled, walk frames and hero-class variants are derived from them."""
import base64, io
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

PIX = .75                       # game units per art pixel (matches the custom hero art)
INK = (18, 10, 26, 255)
TINT = {'warrior': (255, 150, 50), 'mage': (190, 120, 255), 'warlock': (60, 235, 195), 'paladin': (255, 220, 100),
        'hunter': (180, 225, 70), 'rogue': (150, 100, 255), 'priest': (110, 225, 255), 'shaman': (80, 195, 255), 'druid': (100, 245, 160)}

def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()

def unuri(u):
    return Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))).convert('RGBA')

def outside(solid):
    """Empty pixels connected to the border."""
    free = ~np.pad(solid, 1); out = np.zeros_like(free); out[0] = out[-1] = out[:, 0] = out[:, -1] = True
    while True:
        g = out.copy()
        g[1:] |= out[:-1]; g[:-1] |= out[1:]; g[:, 1:] |= out[:, :-1]; g[:, :-1] |= out[:, 1:]
        g &= free
        if (g == out).all(): return out[1:-1, 1:-1]
        out = g

def outline(im):
    a = np.array(im); solid = a[..., 3] > 0
    grow = np.array(Image.fromarray((solid * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    a[grow & ~solid] = INK
    return Image.fromarray(a)

def fill_holes(im):
    big = Image.new('RGBA', (88, 112)); big.alpha_composite(im, (4, 4))
    a = np.array(big).astype(np.float32); solid = a[..., 3] > 90
    # close narrow cuts (so gaps become enclosed), then fill everything enclosed
    m = Image.fromarray((solid * 255).astype(np.uint8))
    closed = np.array(m.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))) > 0
    target = solid | closed
    target |= ~outside(target)
    rgb = a[..., :3].copy(); known = solid.copy()
    while (target & ~known).any():
        acc = np.zeros_like(rgb); n = np.zeros(known.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            k = np.roll(known, (dy, dx), (0, 1)); acc += np.roll(rgb, (dy, dx), (0, 1)) * k[..., None]; n += k
        new = target & ~known & (n > 0)
        rgb[new] = acc[new] / n[new][:, None]; known |= new
    rgb[target & ~solid] *= .78                       # patched areas read as shadowed folds
    rgb = np.clip(rgb * 1.18 + 6, 0, 255)             # lift so heroes stand out from the ground
    out = np.dstack([rgb, target * 255.0]).astype(np.uint8)
    return outline(Image.fromarray(out))

def frame(im):
    """Painted sprites already have their intended gaps: just pad and outline."""
    big = Image.new('RGBA', (88, 112)); big.alpha_composite(im, (4, 4))
    return outline(big)

def walk(im):
    """Four frames from one pose: body bobs, the lower half swings, each side lifts in turn."""
    a = np.array(im); h, w, _ = a.shape; frames = []
    for bob, sway, lift in ((0, 0, 0), (1, 1, -1), (2, 2, -1), (1, 1, 0), (0, 0, 0), (1, -1, 1), (2, -2, 1), (1, -1, 0)):
        f = np.zeros_like(a)
        for y in range(h):
            k = max(0, (y - h * .55) / (h * .45))
            src = min(h - 1, y + (bob if y < h * .75 else 0))
            f[y] = np.roll(a[src], int(round(sway * k)), axis=0)
        if lift:
            cut = int(h * .82); side = slice(0, w // 2) if lift < 0 else slice(w // 2, w)
            f[cut:h - 2, side] = f[cut + 2:h, side]
        frames.append(Image.fromarray(f))
    return frames

def ascend(im, tint):
    a = np.array(im).astype(np.float32); solid = a[..., 3] > 0
    lum = (a[..., :3] @ np.array([.3, .55, .15])) / 255
    ramp = np.clip(np.array(tint) * (lum[..., None] * 1.7 + .12) + np.clip(lum - .55, 0, 1)[..., None] * 420, 0, 255)
    keep = (lum < .12)[..., None]
    a[..., :3] = np.where(keep, a[..., :3], a[..., :3] * .25 + ramp * .75)
    base = Image.fromarray(a.astype(np.uint8))
    m = Image.fromarray((solid * 255).astype(np.uint8))
    ring = np.array(m.filter(ImageFilter.MaxFilter(5))) > 0
    a = np.array(base); a[ring & ~solid] = (*tint, 210)
    return Image.fromarray(a)

def pixelate(im, w, h):
    small = im.resize((round(w / PIX), round(h / PIX)), Image.BOX)
    a = np.array(small)
    rgb = Image.fromarray(a[..., :3]).quantize(28, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    rgb = np.clip((np.array(rgb, np.float32) - 110) * 1.15 + 100, 0, 255)
    solid = a[..., 3] > 140
    return outline(Image.fromarray(np.dstack([rgb, solid * 255.0]).astype(np.uint8)))

def finish(art, bosses):
    heroes = {f.stem: (fill_holes if f.stem in ('warrior', 'mage', 'warlock') else frame)(Image.open(f).convert('RGBA')) for f in (Path(__file__).parent / 'custom').glob('*.png')}
    out = {}
    monsters = {f.stem: outline(Image.open(f).convert('RGBA')) for f in (Path(__file__).parent / 'monsters').glob('*.png')}
    for name in [*heroes, *monsters]:
        art.setdefault(name, None)
    for key, frames in art.items():
        if key == 'ground':
            g = unuri_any(frames[0]).convert('RGB').quantize(40, dither=Image.NONE).convert('RGB')
            out[key] = [uri(g)]
            lum = np.array(g, np.float32) @ np.array([.3, .55, .15], np.float32)
            ash = np.clip(np.stack([lum * .95 + 4, lum * .68 + 4, lum * .62 + 6], -1), 0, 255)
            rng = np.random.default_rng(5)
            for y, x in zip(rng.integers(0, lum.shape[0] - 2, 380), rng.integers(0, lum.shape[1] - 2, 380)):
                ash[y:y + 2, x:x + 2] = [(230, 110, 40), (150, 60, 30), (60, 50, 52)][rng.integers(3)]
            out['ground2'] = [uri(Image.fromarray(ash.astype(np.uint8)))]
            ice = np.clip(np.stack([lum * .72 + 14, lum * .98 + 20, lum * 1.12 + 34], -1), 0, 255)
            rng = np.random.default_rng(9)
            for y, x in zip(rng.integers(0, lum.shape[0] - 3, 420), rng.integers(0, lum.shape[1] - 7, 420)):
                ice[y:y + 2, x:x + int(rng.integers(2, 6))] = [(190, 225, 240), (60, 100, 130), (120, 170, 195)][rng.integers(3)]
            out['ground3'] = [uri(Image.fromarray(ice.astype(np.uint8)))]
            continue
        if key in monsters:
            out[key] = [uri(f) for f in walk(monsters[key])]
            continue
        if key.rstrip('+') in heroes:
            base = heroes[key.rstrip('+')]
            if key.endswith('+'): base = ascend(base, TINT[key[:-1]])
            out[key] = [uri(f) for f in ([base] * 4 if key.startswith('totem') or key == 'treant' else walk(base))]
            if key in TINT and key + '+' not in art:     # later classes: derive the hero-class look
                out[key + '+'] = [uri(f) for f in walk(ascend(base, TINT[key]))]
            continue
        w, h = (140, 170) if key in bosses else (100, 124) if key == 'props' else (80, 104) if key in TINT else (72, 90)
        pix = [pixelate(unuri_any(u), w, h) for u in frames]
        out[key] = [uri(f) for f in pix]
        if key in TINT: out[key + '+'] = [uri(ascend(f, TINT[key])) for f in pix]
    from paint_paths import sprites   # one painted sprite per hero class
    for k, im in sprites().items(): out[k] = [uri(f) for f in walk(im)]
    return out

unuri_any = unuri
