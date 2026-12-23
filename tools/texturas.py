"""Texturas propias de los interiores, dibujadas por código: mármol Calacatta y bouclé.
Escribe textures/pbr/<set>_<mapa>_<2k|1k>.<webp|jpg> (el bouclé solo en 1k: es lo que usa el visor). Solo hace falta correrlo si se cambia una receta.

Uso: python tools/texturas.py [set ...]      (sin nombres: todos). Necesita numpy además de Pillow.
Every texture is seamless (all the noise is periodic) and always comes out the same (fixed seeds).
"""
import os, sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "textures", "pbr")


def grid(n):
    y, x = np.mgrid[0:n, 0:n] / n
    return x, y


def noise(n, seed, fx, fy=None, beta=0.0):
    """Periodic noise, mean 0 and std 1: a band of frequencies around fx (cycles per tile across) and fy (along)."""
    fy = fx if fy is None else fy
    rs = np.random.default_rng(seed)
    k = np.fft.fftfreq(n) * n
    r = np.hypot(k[None, :] / fx, k[:, None] / fy)
    amp = np.exp(-r ** 2) if not beta else 1 / (1 + r ** 2) ** (beta / 2)
    amp[0, 0] = 0
    f = np.fft.ifft2(np.fft.fft2(rs.standard_normal((n, n))) * amp).real
    return (f - f.mean()) / f.std()


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ramp(v, stops):
    """v in 0..1 -> sRGB 0..255 through [(position, '#rrggbb'), ...]"""
    p = [s[0] for s in stops]
    c = np.array([[int(s[1][i:i + 2], 16) for i in (1, 3, 5)] for s in stops], float)
    return np.stack([np.interp(v, p, c[:, i]) for i in range(3)], -1)


def normal(h, metres, relief):
    """Tangent-space OpenGL normal map of a height field 0..1 that is `relief` metres deep on a `metres` wide tile."""
    s = relief / (2 * metres / h.shape[0])
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    l = np.sqrt(dx * dx + dy * dy + 1)
    return np.stack([-dx / l, dy / l, 1 / l], -1) * 127.5 + 127.5


def save(name, ch, a, tags=("2k", "1k")):
    im = Image.fromarray(np.clip(np.round(a), 0, 255).astype(np.uint8))
    for tag in tags:
        px = 1024 * int(tag[0])
        t = im.resize((px, px), Image.LANCZOS) if px != im.width else im
        if ch == "r":
            t.convert("L").save(os.path.join(OUT, "%s_r_%s.jpg" % (name, tag)), quality=72)
        else:
            t.save(os.path.join(OUT, "%s_%s_%s.webp" % (name, ch, tag)), quality=80 if ch == "d" else 60, method=6)
    print(name, ch, [round(float(v), 4) for v in np.atleast_1d(((a / 255) ** 2.2).reshape(-1, a.shape[-1] if a.ndim == 3 else 1).mean(0))])


def marble():
    """Calacatta, 2 x 2 m: white ground, a few broad grey-gold veins on the diagonal and hairlines that leave them."""
    n = 2048
    x, y = grid(n)
    w1, w2, w3 = noise(n, 11, 2.2, beta=3.4), noise(n, 12, 5, beta=3.0), noise(n, 13, 26, beta=2.2)

    def veins(a, b, warp, w, seed):
        ph = a * x + b * y + warp
        d = np.abs((ph + 0.5) % 1 - 0.5)                       # distance to the vein line, in phases
        g = noise(n, seed, 2.5, beta=3)
        return d, np.exp(-(d / (w * (0.35 + 0.65 * smooth(-1.2, 1.5, g)))) ** 1.25) * smooth(-0.9, 0.7, noise(n, seed + 50, 1.8, beta=3.2))

    # the warps stay below the slope of the phase: above it a vein closes on itself and reads as a contour line
    d1, big = veins(1, 2, 0.105 * w1 + 0.026 * w2 + 0.007 * w3, 0.060, 21)
    _, mid = veins(2, 3, -0.15 * w1 + 0.045 * w2 + 0.009 * w3, 0.022, 22)
    _, hair = veins(5, 3, 0.16 * w1 - 0.10 * w2 + 0.014 * w3, 0.016, 23)
    _, hair2 = veins(3, -4, 0.14 * w1 + 0.09 * w2 + 0.014 * w3, 0.010, 24)
    clouds = smooth(-1.0, 2.4, noise(n, 31, 3, beta=2.6)) * 0.5 + smooth(0, 2.6, noise(n, 32, 16, beta=2.0)) * 0.25
    core = big * (0.55 + 0.45 * smooth(-1.2, 1.2, noise(n, 33, 40, beta=1.6)))
    halo = np.exp(-(d1 / 0.13) ** 2) * smooth(-0.6, 0.8, noise(n, 71, 1.8, beta=3.2))
    grey = np.clip(0.60 * core + 0.42 * mid + 0.30 * hair + 0.24 * hair2 + 0.13 * halo + 0.10 * clouds, 0, 1)
    gold = np.clip(0.8 * halo + 0.6 * mid, 0, 1) * smooth(-0.4, 1.4, noise(n, 34, 4, beta=2.8))
    col = ramp(grey, [(0, "#f3f1ec"), (0.18, "#e3e0da"), (0.45, "#b4b1ac"), (0.8, "#84827f"), (1, "#6d6b69")])
    col = col * (1 - gold[..., None] * np.array([0.02, 0.07, 0.17]))
    save("marble", "d", col + 0.8 * noise(n, 35, 300)[..., None])
    save("marble", "r", 255 * np.clip(0.90 + 0.10 * grey, 0, 1))


def boucle():
    """Looped wool, 25 x 25 cm: thousands of small curls lying over each other. Neutral grey (linear mean 0.5): each material tints it."""
    n, m = 1024, 0.25
    rs = np.random.default_rng(5)
    px = n / m
    h = np.zeros((n, n))
    for i in range(7600):
        r, yarn = rs.uniform(1.5, 3.1) * 1e-3 * px, rs.uniform(0.75, 1.15) * 1e-3 * px
        e, a0, span, turn = rs.uniform(0.6, 1), rs.uniform(0, 6.283), rs.uniform(3.4, 6.2), rs.uniform(0, 3.14)
        R = int(r + yarn + 2)
        yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
        u, v = xx * np.cos(turn) + yy * np.sin(turn), (yy * np.cos(turn) - xx * np.sin(turn)) / e
        ang = (np.arctan2(v, u) - a0) % 6.2832
        prof = 1 - (np.abs(np.hypot(u, v) - r) / yarn) ** 2
        z = np.where(ang < span, np.sqrt(np.clip(prof, 0, 1)), 0) * (0.55 + 0.45 * np.sin(np.clip(ang / span, 0, 1) * 3.14))
        z = np.where(z > 0, z * 0.45 + 0.55 * i / 7600, 0)
        cx, cy = rs.integers(0, n, 2)
        iy, ix = (np.arange(-R, R + 1) + cy) % n, (np.arange(-R, R + 1) + cx) % n
        h[np.ix_(iy, ix)] = np.maximum(h[np.ix_(iy, ix)] * 0.985, z)
    h = (h - h.min()) / (h.max() - h.min())
    low = np.fft.ifft2(np.fft.fft2(h) * np.exp(-(np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)) / 45) ** 2)).real
    occ = np.clip(0.5 + 1.5 * (h - low), 0, 1)                                    # the valleys between the curls see less light
    lin = 0.30 + 0.42 * occ + 0.012 * noise(n, 6, 40, beta=1)
    lin *= 0.5 / lin.mean()
    save("fabric", "d", np.repeat((np.clip(lin, 0, 1) ** (1 / 2.2) * 255)[..., None], 3, 2), ("1k",))
    save("fabric", "n", normal(h, m, 0.0022), ("1k",))
    save("fabric", "r", 255 * np.clip(0.98 - 0.10 * h, 0, 1), ("1k",))


SETS = {"marble": marble, "fabric": boucle}

if __name__ == "__main__":
    for k in sys.argv[1:] or SETS:
        SETS[k]()
