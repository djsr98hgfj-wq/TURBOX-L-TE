"""Draw the TURBOX LİTE launcher icons (adaptive layers + legacy) with Pillow.

Background: a blocky sky over a grass strip, like the game's home world.
Foreground: the chunky 3D 'TX' monogram (sunflower T, tomato X, ink outline) with the mint 'LİTE' tag.
"""
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageFilter
import math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, 'res-src', 'baloo2-800.ttf')
INK, SUN, TOM, MINT, PINK, SKY = '#15123b', '#ffd23f', '#ff5b3a', '#19d3a2', '#ff7ac6', '#59c8ff'
SIDE = {SUN: '#d99400', TOM: '#b8301a'}
GLOSS = {SUN: '#fff1a8', TOM: '#ff9a80'}


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def background(size):
    S = 2
    W = size * S
    im = Image.new('RGBA', (W, W), (0, 0, 0, 255))
    d = ImageDraw.Draw(im)
    horizon = int(W * 0.70)
    top, low = rgb('#9fe2ff'), rgb('#3f8dff')
    for y in range(horizon):
        d.line([(0, y), (W, y)], fill=mix(top, low, y / horizon) + (255,))
    # soft blocky clouds
    def cloud(cx, cy, s, a):
        layer = Image.new('RGBA', (W, W), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        for (x0, y0, x1, y1) in ((-1.0, 0.0, 1.0, 0.46), (-0.62, -0.36, 0.38, 0.1), (0.05, -0.2, 0.72, 0.1)):
            ld.rounded_rectangle([cx + x0 * s, cy + y0 * s, cx + x1 * s, cy + y1 * s], radius=s * 0.12, fill=(255, 255, 255, a))
        return layer
    for (cx, cy, s, a) in ((0.20, 0.22, 0.13, 235), (0.83, 0.30, 0.10, 215), (0.62, 0.12, 0.07, 190)):
        im = Image.alpha_composite(im, cloud(W * cx, W * cy, W * s, a))
    d = ImageDraw.Draw(im)
    # grass: a checker of block tops, then the darker front with block seams
    n = 9
    bw = W / n
    face_top = horizon + int(W * 0.055)
    for i in range(n):
        col = '#72e05e' if i % 2 == 0 else '#61d150'
        d.rectangle([i * bw, horizon, (i + 1) * bw, face_top], fill=col)
    d.rectangle([0, face_top, W, W], fill='#3fae46')
    for i in range(1, n):
        d.line([(i * bw, face_top), (i * bw, W)], fill='#36993d', width=max(2, int(W * 0.006)))
    rows = face_top + bw * 0.62
    while rows < W:
        d.line([(0, rows), (W, rows)], fill='#36993d', width=max(2, int(W * 0.006)))
        rows += bw * 0.62
    d.line([(0, horizon), (W, horizon)], fill='#2d8a36', width=max(2, int(W * 0.008)))
    d.line([(0, face_top), (W, face_top)], fill='#2d8a36', width=max(2, int(W * 0.008)))
    return im.resize((size, size), Image.LANCZOS)


def glyph_mask(W, ch, font, x, y, stroke=0):
    m = Image.new('L', (W, W), 0)
    ImageDraw.Draw(m).text((x, y), ch, font=font, fill=255, stroke_width=stroke, stroke_fill=255)
    return m


def glyph(font, ch, stroke):
    """Tight mask of one glyph and the offset of its corner from the text origin."""
    b = font.getbbox(ch, stroke_width=stroke)
    m = Image.new('L', (b[2] - b[0], b[3] - b[1]), 0)
    ImageDraw.Draw(m).text((-b[0], -b[1]), ch, font=font, fill=255, stroke_width=stroke, stroke_fill=255)
    return m, b[0], b[1]


def sweep(W, g, x, y, k0, k1, step, ex, ey):
    """Union of the glyph stamped along the extrusion, from offset k0 down to k1."""
    m, ox, oy = g
    acc = Image.new('L', (W, W), 0)
    k = k0
    while k >= k1:
        acc.paste(255, (int(round(x + ox + k * ex)), int(round(y + oy + k * ey))), m)
        k -= step
    return acc


def foreground(size):
    """Extruded TX monogram plus the LİTE tag, kept inside the adaptive icon's safe circle."""
    S = 4  # supersample
    W = size * S
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(FONT, int(W * 0.40))
    sw = int(W * 0.021)       # ink outline
    depth = int(W * 0.040)    # extrusion length
    ex, ey = 0.30, 1.0        # extrusion direction: down, a little to the right
    bt = d.textbbox((0, 0), 'T', font=font, stroke_width=sw)
    bx = d.textbbox((0, 0), 'X', font=font, stroke_width=sw)
    gap = -int(W * 0.030)
    tw = (bt[2] - bt[0]) + gap + (bx[2] - bx[0]) + depth * ex
    top, bottom = min(bt[1], bx[1]), max(bt[3], bx[3]) + depth * ey
    cx, cy = W * 0.50, W * 0.425
    x0 = cx - tw / 2 - bt[0]
    y0 = cy - (bottom - top) / 2 - top
    xx = x0 + (bt[2] - bt[0]) + gap - (bx[0] - bt[0])
    ink, inner = Image.new('RGBA', (W, W), INK), max(1, int(sw * 0.25))
    for (ch, x, face) in (('T', x0, SUN), ('X', xx, TOM)):
        # 1) ink silhouette of the whole block letter
        sil = sweep(W, glyph(font, ch, sw), x, y0, depth, 0, max(1, S // 2), ex, ey)
        im.paste(ink, (0, 0), sil)
        # 2) the side walls in a darker shade, leaving an ink rim
        side = sweep(W, glyph(font, ch, inner), x, y0, depth - int(sw * 0.7), 1, max(1, S // 2), ex, ey)
        im.paste(Image.new('RGBA', (W, W), SIDE[face]), (0, 0), side)
        # 3) the face with its outline, and a gloss along the top edges
        d = ImageDraw.Draw(im)
        d.text((x, y0), ch, font=font, fill=face, stroke_width=sw, stroke_fill=INK)
        m = glyph_mask(W, ch, font, x, y0)
        rim = ImageChops.subtract(m, glyph_mask(W, ch, font, x + W * 0.004, y0 + W * 0.016))
        rim = rim.filter(ImageFilter.GaussianBlur(W * 0.002)).point(lambda v: int(v * 0.85))
        im.paste(Image.new('RGBA', (W, W), GLOSS[face]), (0, 0), ImageChops.multiply(rim, m))

    # the LİTE tag, tilted like the logo in the game
    tag = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    td = ImageDraw.Draw(tag)
    pf = ImageFont.truetype(FONT, int(W * 0.100))
    caps = td.textbbox((0, 0), 'LITE', font=pf)
    # the bundled font has no 'İ', so the dot over the I is drawn by hand
    ib = pf.getbbox('I')
    iw = ib[2] - ib[0]
    dot, lift = iw * 0.86, iw * 0.26
    pw, ph = (caps[2] - caps[0]) + W * 0.08, W * 0.145
    px, py = W * 0.5 - pw / 2, W * 0.600
    r, bwid, drop = ph * 0.30, int(W * 0.012), int(W * 0.016)
    td.rounded_rectangle([px, py + drop, px + pw, py + ph + drop], radius=r, fill=INK)
    td.rounded_rectangle([px, py, px + pw, py + ph], radius=r, fill=MINT, outline=INK, width=bwid)
    ink_top, ink_bot = caps[1] - lift - dot, caps[3]
    tx = W * 0.5 - (caps[0] + caps[2]) / 2
    ty = py + ph / 2 - (ink_top + ink_bot) / 2
    td.text((tx, ty), 'LITE', font=pf, fill=INK)
    ic = tx + td.textbbox((0, 0), 'LI', font=pf)[2] - iw / 2
    dy = ty + caps[1] - lift - dot
    td.ellipse([ic - dot / 2, dy, ic + dot / 2, dy + dot], fill=INK)
    tag = tag.rotate(4, center=(W * 0.5, py + ph / 2), resample=Image.BICUBIC)
    im = Image.alpha_composite(im, tag)

    # sparkles
    d = ImageDraw.Draw(im)
    def star(cx, cy, r, col):
        pts = []
        for i in range(8):
            rr = r if i % 2 == 0 else r * 0.42
            a = -math.pi / 2 + i * math.pi / 4
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        d.polygon(pts, fill=col, outline=INK, width=int(W * 0.007))
    star(W * 0.30, W * 0.255, W * 0.045, MINT)
    star(W * 0.725, W * 0.705, W * 0.036, PINK)
    d.ellipse([W * 0.70 - W * 0.016, W * 0.25 - W * 0.016, W * 0.70 + W * 0.016, W * 0.25 + W * 0.016], fill=SKY, outline=INK, width=int(W * 0.006))
    return im.resize((size, size), Image.LANCZOS)


def legacy(size):
    S = 2
    W = size * S
    bg = background(W)
    fg = foreground(W)
    # the adaptive foreground is drawn for a 108dp canvas; the legacy icon shows roughly the middle 80dp
    crop = int(W * (14 / 108))
    fg = fg.crop((crop, crop, W - crop, W - crop)).resize((W, W), Image.LANCZOS)
    bg = bg.crop((crop, crop, W - crop, W - crop)).resize((W, W), Image.LANCZOS)
    full = Image.alpha_composite(bg, fg)
    mask = Image.new('L', (W, W), 0)
    md = ImageDraw.Draw(mask)
    pad = int(W * 0.04)
    md.rounded_rectangle([pad, pad, W - pad, W - pad], radius=int(W * 0.22), fill=255)
    out = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    shadow = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle([pad, pad + int(W * 0.02), W - pad, W - pad + int(W * 0.02)], radius=int(W * 0.22), fill=(21, 18, 59, 120))
    out = Image.alpha_composite(out, shadow.filter(ImageFilter.GaussianBlur(W * 0.01)))
    out.paste(full, (0, 0), mask)
    od = ImageDraw.Draw(out)
    od.rounded_rectangle([pad, pad, W - pad, W - pad], radius=int(W * 0.22), outline=INK, width=int(W * 0.018))
    return out.resize((size, size), Image.LANCZOS)


def build(outdir):
    os.makedirs(outdir, exist_ok=True)
    bg, fg = background(432), foreground(432)
    bg.save(os.path.join(outdir, 'ic_launcher_bg.png'), optimize=True)
    fg.save(os.path.join(outdir, 'ic_launcher_fg.png'), optimize=True)
    legacy(192).save(os.path.join(outdir, 'ic_launcher.png'), optimize=True)
    legacy(512).save(os.path.join(outdir, 'ic_launcher_512.png'), optimize=True)
    # preview of the adaptive icon under the usual 72dp circle mask (what most launchers show)
    W = 432
    comp = Image.alpha_composite(bg, fg)
    m = Image.new('L', (W, W), 0)
    k = W * (18 / 108)
    ImageDraw.Draw(m).ellipse([k, k, W - k, W - k], fill=255)
    prev = Image.new('RGBA', (W, W), (255, 255, 255, 0))
    prev.paste(comp, (0, 0), m)
    prev.save(os.path.join(outdir, 'preview_round.png'))


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'build', 'icons'))
    print('icons ok')
