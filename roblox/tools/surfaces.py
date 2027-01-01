# Draws the surfaces of the Roblox version (grass, earth, concrete, tar, painted walls, sheet metal, leaves, dirt on walls): all of it
# made here from noise and strokes, no photograph. Every picture meets itself at its edges. They are multiplied with the colour of a
# part, so they are light and nearly grey.   python3 roblox/tools/surfaces.py [name …]   -> roblox/textures/*.jpg, *.png
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'textures'); N = 1024

def noise(rng, beta, lo=1, hi=400, sx=1.0, sy=1.0):  # clouds without a seam: white noise, filtered (sx, sy stretch it)
    f = np.fft.fft2(rng.standard_normal((N, N))); y, x = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing='ij')
    r = np.hypot(x * sx, y * sy); k = np.where((r >= lo) & (r <= hi), np.maximum(r, 1) ** -beta, 0); q = np.fft.ifft2(f * k).real
    return (q - q.mean()) / (q.std() + 1e-9)
def soft(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, s): # round the edges as well
    f = np.fft.fftfreq(N); g = np.exp(-2 * (math.pi * s) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2)); return np.fft.ifft2(np.fft.fft2(a) * g).real
class Sheet: # things drawn on a picture that goes on over its edges
    def __init__(s, mode='L', bg=0, k=2): s.k = k; s.m = Image.new(mode, (N * k, N * k), bg); s.d = ImageDraw.Draw(s.m)
    def each(s, x, y, r, f):
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if -r < x + ox < N + r and -r < y + oy < N + r: f((x + ox) * s.k, (y + oy) * s.k)
    def line(s, pts, w, c):
        x0, y0 = pts[0]; r = max(math.hypot(x - x0, y - y0) for x, y in pts) + w
        s.each(x0, y0, r, lambda X, Y: s.d.line([(X + (x - x0) * s.k, Y + (y - y0) * s.k) for x, y in pts], c, max(1, round(w * s.k)), 'curve'))
    def poly(s, x0, y0, pts, c):
        r = max(math.hypot(x, y) for x, y in pts) + 1; s.each(x0, y0, r, lambda X, Y: s.d.polygon([(X + x * s.k, Y + y * s.k) for x, y in pts], c))
    def get(s): a = np.asarray(s.m.resize((N, N), Image.BOX)).astype(float) / 255; return a
def crack(rng, sh, x, y, a, n, step, w, c, fork=0.12):
    pts = [(x, y)]; a0 = a
    for i in range(n):
        a = a0 + (a - a0) * 0.72 + rng.normal(0, 0.42); a0 += rng.normal(0, 0.05); x += math.cos(a) * step; y += math.sin(a) * step; pts.append((x, y))
        if rng.random() < fork and n - i > 4: crack(rng, sh, x, y, a + rng.choice([-1, 1]) * rng.uniform(0.6, 1.2), (n - i) // 2, step, w * 0.7, c, fork)
    for i in range(0, len(pts) - 1, 6): sh.line(pts[i:i + 7], w * (1 - 0.6 * i / len(pts)), c)
def save(name, rgb, height, strength, rough, mean=0.9):
    l = rgb @ np.array([0.3, 0.59, 0.11]); rgb = rgb * mean / l.mean(); k = max(0.9, mean); rgb = np.where(rgb > k, k + (1 - k) * np.tanh((rgb - k) / (1 - k)), rgb) # (no darker than the plain colour was)
    rgb = np.clip(rgb, 0, 1); Image.fromarray((rgb * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/{name}.jpg', quality=90, subsampling=0)
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength; gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True) # (green points up)
    Image.fromarray(((n * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/{name}_n.jpg', quality=90, subsampling=0)
    if np.ptp(rough) > 0.01: Image.fromarray((np.clip(rough, 0, 1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{OUT}/{name}_r.jpg', quality=88)
    print(name, 'mean', (rgb.mean((0, 1))).round(3))
def tint(v, c): return v[..., None] * np.array(c)
def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]

def grass(): # short turf seen from above: tufts leaning every way, dry blades, a little earth between them
    r = np.random.default_rng(5); patch = noise(r, 1.5, 1, 14); H = Sheet('L', 0); C = Sheet('RGB', (92, 104, 70)); G = (patch - patch.min()) / np.ptp(patch)
    for layer in range(4):
        for _ in range(9000):
            x, y = r.uniform(0, N, 2); g = G[int(y) % N, int(x) % N]; lean = patch[int(y), int(x)] * 1.3 + r.normal(0, 0.9); l = r.uniform(10, 26) * (0.75 + 0.5 * g); w = r.uniform(1.6, 3.4)
            dry = r.random() < 0.05 + 0.10 * (g < 0.35); v = (0.58 + layer * 0.10) + r.normal(0, 0.07) + (g - 0.5) * 0.10; h = r.uniform(-0.1, 0.14)
            c = (v * 1.22, v * 1.02, v * 0.78) if dry else (v * (0.88 + h), v * 1.03, v * (0.80 - h * 0.7)); c = tuple(int(max(0, min(255, q * 255))) for q in c)
            dx, dy = math.sin(lean) * l, -math.cos(lean) * l; b = r.normal(0, 0.16) * l; nx, ny = -dy / l * w / 2, dx / l * w / 2
            p = [(nx, ny), (dx * 0.5 + b + nx * 0.8, dy * 0.5 + ny * 0.8), (dx + b, dy), (dx * 0.5 + b - nx * 0.8, dy * 0.5 - ny * 0.8), (-nx, -ny)]
            C.poly(x, y, p, c); H.poly(x, y, p, 60 + layer * 45 + int(r.integers(0, 30)))
    for _ in range(150): # clover
        x, y = r.uniform(0, N, 2); s = r.uniform(4, 7); a = r.uniform(0, 6); v = r.uniform(0.62, 0.85)
        for k in range(3): t = a + k * 2.094; C.poly(x + math.cos(t) * s, y + math.sin(t) * s, [(math.cos(q) * s, math.sin(q) * s) for q in np.linspace(0, 6.28, 9)], tuple(int(255 * q * v) for q in (0.78, 1, 0.74)))
    c = C.get(); h = blur(H.get(), 0.7); c = c * 0.78 + 0.22 * c.mean((0, 1)); save('grass', c, h, 2.2, 0.82 + 0.1 * h, 0.84)
def earth(): # trodden earth: crumbs, pebbles, cracks where it dried, a few old leaves
    r = np.random.default_rng(8); big, mid, fine = noise(r, 1.6, 1, 20), noise(r, 1.1, 12, 120), noise(r, 0.2, 120, 512); v = 0.80 + 0.055 * big + 0.05 * mid + 0.05 * fine; h = 0.30 * mid + 0.16 * fine
    c = np.stack([v * (1.02 + 0.015 * big), v * (0.985 - 0.005 * big), v * (0.93 - 0.02 * big)], -1); S, D, L = Sheet('L', 0), Sheet('L', 0), Sheet('RGB', (0, 0, 0))
    for _ in range(1500):
        x, y = r.uniform(0, N, 2); s = min(15, 2 + r.exponential(2.5)); a = r.uniform(0, 6); q = [(math.cos(t) * s * r.uniform(0.75, 1.1) * 1.25, math.sin(t) * s * r.uniform(0.75, 1.1)) for t in np.linspace(0, 6.28, 10)[:-1]]; q = [(p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a)) for p in q]
        D.poly(x + 1.5, y + 2, q, 255); g = r.uniform(0.62, 1.0); S.poly(x, y, q, 255); L.poly(x, y, q, tuple(int(255 * min(1, g * k)) for k in (1.0, 0.97, 0.93)))
    d, s, l = blur(D.get(), 1.2), S.get(), L.get(); c *= (1 - 0.35 * d)[..., None]; c = mix(c, l, np.clip(s, 0, 1) * 0.85); h = h + blur(s, 1.6) * 1.5
    K = Sheet('L', 0)
    for _ in range(9): crack(r, K, *r.uniform(0, N, 2), r.uniform(0, 6.3), 42, 9, 3.0, 255, 0.16)
    k = blur(K.get(), 0.8) * soft(-0.4, 0.8, big); c *= (1 - 0.42 * k)[..., None]; h -= k * 1.2
    save('earth', c, h, 0.9, 0.94 + 0 * h)
def concrete(): # a yard poured years ago: clouds, pores, hair cracks, rings where water stood
    r = np.random.default_rng(12); big, mid, fine, grain = noise(r, 1.7, 1, 12), noise(r, 1.3, 6, 90), noise(r, 0.5, 60, 300), noise(r, 0, 200, 512)
    v = 0.855 + 0.045 * big + 0.032 * mid + 0.022 * fine + 0.02 * grain; h = 0.05 * mid + 0.07 * fine + 0.05 * grain
    w = noise(r, 2.0, 2, 30); ring = np.exp(-((w - 0.95) / 0.07) ** 2) * soft(-1, 1, mid); wet = soft(0.9, 1.3, w); v -= 0.07 * ring + 0.045 * wet
    P, K = Sheet('L', 0), Sheet('L', 0)
    for _ in range(1700): x, y = r.uniform(0, N, 2); s = min(3.2, 0.6 + r.exponential(0.6)); P.poly(x, y, [(math.cos(t) * s, math.sin(t) * s) for t in np.linspace(0, 6.28, 8)[:-1]], int(r.uniform(110, 255)))
    for i in range(5): crack(r, K, *r.uniform(0, N, 2), r.uniform(0, 6.3), 55, 9, 2.6 if i < 2 else 1.6, 255, 0.10)
    p, k = blur(P.get(), 0.5), blur(K.get(), 0.6); v -= 0.22 * p + 0.36 * k + 0.05 * blur(k, 9) * 4; h -= p * 0.9 + k * 1.3
    c = tint(v, (1.0, 0.99, 0.965)); m = soft(1.2, 2.1, noise(r, 1.7, 3, 60)); c *= 1 - m[..., None] * np.array([0.08, 0.045, 0.09]) # (a breath of green where it stays damp)
    save('concrete', c, h, 1.6, 0.86 - 0.22 * wet + 0.05 * mid, 0.935)
def asphalt(): # stones of every grey pressed into tar
    r = np.random.default_rng(3); big, mid, grain = noise(r, 1.6, 1, 14), noise(r, 1.0, 10, 90), noise(r, 0, 150, 512); v = 0.60 + 0.04 * big + 0.03 * mid + 0.05 * grain; h = 0.1 * grain
    S, L = Sheet('L', 0), Sheet('L', 0)
    for _ in range(15000): x, y = r.uniform(0, N, 2); s = min(6.5, 1.3 + r.exponential(1.15)); q = [(math.cos(t) * s * r.uniform(0.7, 1.15), math.sin(t) * s * r.uniform(0.7, 1.15)) for t in np.linspace(0, 6.28, 7)[:-1]]; S.poly(x, y, q, 255); L.poly(x, y, q, int(255 * min(1, max(0.42, r.normal(0.78, 0.13)))))
    s, l = S.get(), L.get() / np.maximum(S.get(), 1e-3); v = v * (1 - s * 0.85) + np.clip(l, 0, 1) * (1 + 0.05 * big) * s * 0.85; h += blur(s, 0.8) * 0.9
    K = Sheet('L', 0)
    for i in range(5): crack(r, K, *r.uniform(0, N, 2), r.uniform(0, 6.3), 44, 10, 3.2, 255, 0.14)
    k = blur(K.get(), 0.8); v *= 1 - 0.5 * k; h -= k * 1.5; wear = soft(0.5, 1.7, noise(r, 1.7, 2, 40)); v *= 1 + 0.09 * wear
    save('asphalt', tint(v, (1.0, 0.99, 0.985)), h, 1.5, 0.9 - 0.12 * wear, 0.86)
def plaster(): # a wall painted with the roller more than once: orange peel, streaks of rain, hair cracks, chalky places
    r = np.random.default_rng(21); big, mid, peel = noise(r, 1.7, 1, 10), noise(r, 1.3, 5, 70), noise(r, 0.1, 45, 130); v = 0.905 + 0.018 * big + 0.015 * mid + 0.014 * peel; h = 0.16 * peel + 0.05 * mid
    st = noise(r, 0.9, 4, 300, 1.0, 9.0); run = soft(0.6, 2.4, st) * soft(-0.8, 0.9, noise(r, 1.4, 1, 9)); v -= 0.06 * run; pale = soft(0.9, 2.0, noise(r, 1.5, 3, 50)); v += 0.045 * pale
    K, F = Sheet('L', 0), Sheet('L', 0)
    for i in range(4): crack(r, K, *r.uniform(0, N, 2), r.uniform(0, 6.3), 46, 9, 1.7, 255, 0.13)
    for _ in range(46): # paint come off, the grey under it
        x, y = r.uniform(0, N, 2); s = 1.5 + r.exponential(2.6); F.poly(x, y, [(math.cos(t) * s * r.uniform(0.5, 1.3), math.sin(t) * s * r.uniform(0.5, 1.3)) for t in np.linspace(0, 6.28, 12)[:-1]], 255)
    k, f = blur(K.get(), 0.6), blur(F.get(), 0.5); v -= 0.28 * k; h -= k * 1.0 + f * 0.9; c = tint(v, (1.0, 0.992, 0.975)); c = mix(c, tint(0.74 + 0.05 * peel, (1, 0.98, 0.94)), f * 0.8)
    save('plaster', c, h, 0.5, 0.78 + 0.05 * mid - 0.10 * run, 0.955)
def sheet(): # painted metal sheet out in the weather
    r = np.random.default_rng(33); big, mid, grain = noise(r, 1.7, 1, 12), noise(r, 1.4, 5, 90), noise(r, 0, 200, 512); st = noise(r, 0.9, 5, 300, 1.0, 12.0); v = 0.89 + 0.035 * big + 0.03 * mid + 0.012 * grain - 0.07 * soft(0.5, 2.3, st); h = 0.03 * mid + 0.02 * grain
    ru = soft(1.5, 2.5, noise(r, 1.5, 4, 120)) * soft(0.0, 1.2, big + 0.5); c = tint(v, (1, 0.995, 0.985)); c = mix(c, np.stack([0.80 * v, 0.60 * v, 0.44 * v], -1), ru * 0.75); S = Sheet('L', 0)
    for _ in range(60): x, y = r.uniform(0, N, 2); a = r.uniform(0, 3.14); l = r.uniform(10, 60); S.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], 1.2, int(r.uniform(90, 255)))
    s = blur(S.get(), 0.4); c *= (1 - 0.16 * s)[..., None]; save('sheet', c, h - s * 0.1 + ru * 0.15 * mid, 1.2, 0.52 + 0.4 * ru + 0.06 * mid, 0.945)
def leaves(): # a hedge, a crown: leaves over leaves, the lower ones in the shade
    r = np.random.default_rng(44); C, H = Sheet('RGB', (52, 62, 46)), Sheet('L', 0)
    for layer in range(5):
        for _ in range([700, 620, 520, 420, 300][layer]):
            x, y = r.uniform(0, N, 2); l = r.uniform(38, 66); w = l * r.uniform(0.36, 0.5); a = r.uniform(0, 6.283); v = 0.40 + layer * 0.125 + r.normal(0, 0.05); e = r.uniform(-0.08, 0.14); ca, sa = math.cos(a), math.sin(a)
            def turn(p): return [(q[0] * ca - q[1] * sa, q[0] * sa + q[1] * ca) for q in p]
            up = [(l * t, w / 2 * math.sin(math.pi * t ** 0.8)) for t in np.linspace(0, 1, 9)]; dn = [(p[0], -p[1]) for p in up]
            col = lambda k: tuple(int(max(0, min(255, 255 * v * q * k))) for q in (0.94 + e, 1.04, 0.80 - e * 0.5))
            C.poly(x + 2, y + 4, turn(up + dn[::-1]), tuple(int(255 * v * 0.42) for _ in range(3))); C.poly(x, y, turn(up), col(1.05)); C.poly(x, y, turn(dn), col(0.86))
            X, Y = l * ca, l * sa; C.line([(x, y), (x + X, y + Y)], 1.4, col(1.25)); H.poly(x, y, turn(up + dn[::-1]), 40 + layer * 42 + int(r.integers(0, 30))); H.line([(x, y), (x + X, y + Y)], 1.6, 25 + layer * 42)
    save('leaves', C.get(), blur(H.get(), 1.0), 3.2, 0.62 + 0 * H.get(), 0.78)
def dirt(): # what the weather leaves on a wall, see-through: runs from the top, damp and moss at the foot. Round its sides only
    r = np.random.default_rng(52); y = np.linspace(0, 1, N)[:, None] * np.ones((1, N)); big, mid, fine = noise(r, 1.5, 2, 40), noise(r, 1.1, 10, 160), noise(r, 0.3, 80, 512)
    col = lambda f, lo=3, hi=160: (lambda q: (q - q.mean()) / q.std())(np.fft.ifft(np.fft.fft(r.standard_normal(N)) * np.where((np.abs(np.fft.fftfreq(N) * N) >= lo) & (np.abs(np.fft.fftfreq(N) * N) <= hi), np.maximum(np.abs(np.fft.fftfreq(N) * N), 1) ** -f, 0)).real)
    length = 0.10 + 0.16 * np.clip(col(0.9) + 0.2, 0, 3); run = np.clip(1 - y / np.maximum(length[None, :], 1e-3), 0, 1) ** 0.8 * soft(-0.1, 1.9, col(0.55, 5, 200))[None, :] * (0.75 + 0.25 * soft(-1, 1, mid)); lip = np.clip(1 - y / 0.035, 0, 1) * 0.7
    foot = soft(0.0, 1.0, (y - (0.86 - 0.05 * big - 0.025 * mid)) / 0.14); splash = soft(0.5, 1.6, mid + fine * 0.5) * soft(0.62, 0.98, y) * 0.5
    a = np.clip(np.maximum(run * 0.55, lip * 0.5) * (1 + 0.15 * fine) + foot * 0.62 * (1 + 0.14 * fine) + splash * 0.5, 0, 0.85); g = soft(0.3, 0.9, foot + 0.25 * big * foot)
    c = mix(np.ones((N, N, 3)) * np.array([62, 60, 54]), np.ones((N, N, 3)) * np.array([70, 76, 46]), np.clip(g, 0, 1)); Image.fromarray(np.dstack([np.clip(c, 0, 255), a * 255]).astype(np.uint8), 'RGBA').resize((1024, 512), Image.LANCZOS).save(f'{OUT}/dirt.png', optimize=True); print('dirt')
def cloth(): # a school shirt, ironed: smooth, the threads only just there, no crease (user)
    r = np.random.default_rng(61); y, x = np.mgrid[0:N, 0:N]; big, fine = noise(r, 1.7, 1, 7), noise(r, 0.1, 200, 512); k = 2 * math.pi * 256 / N; t = 0.5 + 0.25 * np.sin(x * k) + 0.25 * np.sin(y * k)
    v = 0.94 + 0.006 * big + 0.006 * fine - 0.012 * t; save('cloth', tint(v, (1, 0.998, 0.994)), 0.02 * t, 0.8, 0.78 + 0.01 * big, 0.955)
def knit(): # what is worn for sport: a knitted cloth, small cells in rows, each other row moved by half of one
    r = np.random.default_rng(65); y, x = np.mgrid[0:N, 0:N]; big, fine = noise(r, 1.7, 1, 7), noise(r, 0.1, 200, 512); n = 88; row = np.floor(y * n / N); u = (x * n / N + 0.5 * (row % 2)) % 1 - 0.5; w = (y * n / N) % 1 - 0.5
    h = 1 - soft(0.14, 0.52, np.hypot(u, w)); v = 0.90 + 0.008 * big + 0.008 * fine + 0.075 * (h - 0.5); save('knit', tint(v, (1, 0.998, 0.994)), 0.35 * h, 2.2, 0.92 + 0 * v, 0.94)
def leopard(): # พี่น้อย's set: broken dark rings round a browner middle, strewn closely, small spots between; the cloth's colour is the part's
    r = np.random.default_rng(71); C = Sheet('L', 242); big = noise(r, 1.7, 1, 7); P = []
    def strewn(n, near, lo, hi):
        for _ in range(n):
            x, y = r.uniform(0, N, 2); R = r.uniform(lo, hi)
            if all(math.hypot((x - a + N / 2) % N - N / 2, (y - b + N / 2) % N - N / 2) > R + q + near for a, b, q in P): P.append((x, y, R)); yield x, y, R
    for x, y, R in strewn(9000, 9, 40, 58):
        sq = r.uniform(0.7, 1); tl = r.uniform(0, 3.14); w1 = r.uniform(0, 6.28); pt = lambda t, k: (lambda u, v: (u * math.cos(tl) - v * math.sin(tl), u * math.sin(tl) + v * math.cos(tl)))(math.cos(t) * R * k * (1 + 0.1 * math.sin(2 * t + w1)), math.sin(t) * R * k * sq * (1 + 0.1 * math.sin(3 * t + w1)))
        C.poly(x, y, [pt(t, 0.8) for t in np.linspace(0, 6.28, 24)], 186); t = r.uniform(0, 6.28); end = t + 6.28
        while t < end - 0.7: # the ring: pieces of any length, thick in the middle
            l = min(r.uniform(0.8, 2.3), end - t - 0.25); ts = np.linspace(t, t + l, 10); w = r.uniform(0.13, 0.22); f = [w * (0.45 + 0.55 * math.sin(math.pi * q / 9)) for q in range(10)]
            C.poly(x, y, [pt(a, 0.86 + b) for a, b in zip(ts, f)] + [pt(a, 0.86 - b) for a, b in zip(ts[::-1], f[::-1])], 34); t += l + r.uniform(0.25, 0.5)
    for x, y, R in strewn(5000, 7, 9, 17): C.poly(x, y, [(math.cos(t) * R * 1.1, math.sin(t) * R * 0.85) for t in np.linspace(0, 6.28, 12)], 40)
    v = blur(C.get(), 1.2) + 0.006 * big; c = tint(v, (1, 0.99, 0.97)); save('leopard', c, 0.02 * big, 0.5, 0.9 + 0 * v, (c @ np.array([0.3, 0.59, 0.11])).mean())
def skin(): # uneven as skin is: warmer here, paler there, fine pores
    r = np.random.default_rng(62); big, mid, fine = noise(r, 1.5, 2, 16), noise(r, 1.0, 14, 120), noise(r, 0.1, 150, 512); v = 0.90 + 0.014 * big + 0.012 * mid + 0.010 * fine; w = np.clip(0.005 * big + 0.005 * mid, -0.012, 0.03)
    save('skin', np.stack([v * (1 + w), v * (0.99 - w * 0.6), v * (0.98 - w * 0.8)], -1), 0.03 * mid + 0.03 * fine, 1.4, 0.62 + 0.05 * mid, 0.93)
def hair(): # locks over locks, each of many hairs, light along their backs
    r = np.random.default_rng(63); C, H = Sheet('L', 92), Sheet('L', 0)
    for layer in range(5):
        for _ in range(620):
            x, y = r.uniform(0, N, 2); l = r.uniform(70, 170); a = math.pi / 2 + r.normal(0, 0.42); b = r.normal(0, 0.35); w = r.uniform(3, 9); v = 0.46 + layer * 0.10 + r.normal(0, 0.07); pts = [(x + math.cos(a + b * t) * l * t, y + math.sin(a + b * t) * l * t) for t in np.linspace(0, 1, 7)]
            C.line([(q[0] + w * 0.5, q[1]) for q in pts], w, int(255 * max(0, v - 0.17))); C.line(pts, w, int(255 * min(1, v))); C.line(pts[1:5], max(1, w * 0.3), int(255 * min(1, v + 0.14))); H.line(pts, w, 50 + layer * 40)
    save('hair', tint(C.get(), (1, 0.985, 0.97)), blur(H.get(), 1.0), 2.6, 0.55 + 0 * H.get(), 0.78)
def paint(): # a car's paint after some years on the road: dust that settled, fine scratches, hardly a wave
    r = np.random.default_rng(64); big, mid, fine = noise(r, 1.7, 1, 10), noise(r, 1.2, 8, 90), noise(r, 0, 200, 512); d = soft(-1.5, 3.2, big * 0.9 + mid * 0.35); v = 0.93 + 0.012 * big + 0.008 * fine - 0.05 * d; S = Sheet('L', 0)
    for _ in range(90): x, y = r.uniform(0, N, 2); a = r.normal(0, 0.5); l = r.uniform(20, 110); S.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], 1, int(r.uniform(60, 190)))
    s = blur(S.get(), 0.4); c = mix(tint(v, (1, 1, 1)), tint(v, (0.95, 0.90, 0.82)), d * 0.5); c *= (1 - 0.07 * s)[..., None]; save('paint', c, 0.02 * big + 0.01 * mid - 0.03 * s, 1.0, 0.34 + 0.2 * d + 0.1 * s, 0.93)
def clear(name, a, c=(22, 20, 30)): Image.fromarray(np.dstack([np.ones(a.shape + (3,)) * np.array(c), np.clip(a, 0, 1) * 255]).astype(np.uint8), 'RGBA').save(f'{OUT}/{name}.png', optimize=True); print(name)
def shade(): # see-through: the light lost towards the sides and the ends of an arm, a leg, a chest (so that a block looks round)
    y, x = np.mgrid[0:256, 0:256] / 255; e = np.minimum(x, 1 - x); a = 0.24 * (1 - soft(0, 0.34, e)) ** 1.5 + 0.12 * (1 - soft(0, 0.10, y)) + 0.20 * soft(0.78, 1, y) ** 1.3; clear('shade', np.minimum(a, 0.5))
def blob(): # see-through: the dark under whoever stands there
    y, x = np.mgrid[0:256, 0:256] / 127.5 - 1; q = np.maximum(np.hypot(x, y), 0); clear('blob', 0.62 * (1 - soft(0.28, 0.98, q)) ** 1.2, (12, 14, 18))
ALL = dict(grass=grass, earth=earth, concrete=concrete, asphalt=asphalt, plaster=plaster, sheet=sheet, leaves=leaves, dirt=dirt, cloth=cloth, knit=knit, leopard=leopard, skin=skin, hair=hair, paint=paint, shade=shade, blob=blob)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[1:] or ALL: ALL[n]()
