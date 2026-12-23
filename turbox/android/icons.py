"""Draw the TURBOX launcher icons (adaptive layers + legacy) with Pillow."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, 'res-src', 'baloo2-800.ttf')
INK, BLUE, SUN, TOM, MINT, PINK, SKY = '#15123b', '#2347ff', '#ffd23f', '#ff5b3a', '#19d3a2', '#ff7ac6', '#59c8ff'


def background(size):
    im = Image.new('RGBA', (size, size), BLUE)
    d = ImageDraw.Draw(im)
    step = size / 13.5
    r = size / 150
    y = step / 2
    row = 0
    while y < size:
        x = step / 2 + (step / 2 if row % 2 else 0)
        while x < size:
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 34))
            x += step
        y += step
        row += 1
    return im


def foreground(size):
    """Monogram 'TX' like the hub logo: sunflower T, tomato X, ink outline and a hard drop shadow."""
    S = 4  # supersample
    W = size * S
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(FONT, int(W * 0.50))
    sw = int(W * 0.026)
    shadow = int(W * 0.03)
    # measure both letters
    bt = d.textbbox((0, 0), 'T', font=font, stroke_width=sw)
    bx = d.textbbox((0, 0), 'X', font=font, stroke_width=sw)
    gap = -int(W * 0.035)
    tw = (bt[2] - bt[0]) + gap + (bx[2] - bx[0])
    th = max(bt[3], bx[3]) - min(bt[1], bx[1])
    x0 = (W - tw) / 2 - bt[0]
    y0 = (W - th) / 2 - min(bt[1], bx[1]) - shadow / 2
    xx = x0 + (bt[2] - bt[0]) + gap - (bx[0] - bt[0])
    for (ch, x, col) in (('T', x0, SUN), ('X', xx, TOM)):
        d.text((x, y0 + shadow), ch, font=font, fill=INK, stroke_width=sw, stroke_fill=INK)
    for (ch, x, col) in (('T', x0, SUN), ('X', xx, TOM)):
        d.text((x, y0), ch, font=font, fill=col, stroke_width=sw, stroke_fill=INK)
    # sparkles
    def star(cx, cy, r, col):
        pts = []
        import math
        for i in range(8):
            rr = r if i % 2 == 0 else r * 0.42
            a = -math.pi / 2 + i * math.pi / 4
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        d.polygon(pts, fill=col, outline=INK, width=int(W * 0.008))
    star(W * 0.30, W * 0.27, W * 0.05, MINT)
    star(W * 0.73, W * 0.74, W * 0.04, PINK)
    d.ellipse([W * 0.70 - W * 0.018, W * 0.27 - W * 0.018, W * 0.70 + W * 0.018, W * 0.27 + W * 0.018], fill=SKY, outline=INK, width=int(W * 0.007))
    return im.resize((size, size), Image.LANCZOS)


def legacy(size):
    S = 4
    W = size * S
    bg = background(W)
    fg = foreground(W)
    # the adaptive foreground is drawn for a 108dp canvas; the legacy icon shows roughly the middle 80dp
    crop = int(W * (14 / 108))
    fg = fg.crop((crop, crop, W - crop, W - crop)).resize((W, W), Image.LANCZOS)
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
    background(432).save(os.path.join(outdir, 'ic_launcher_bg.png'), optimize=True)
    foreground(432).save(os.path.join(outdir, 'ic_launcher_fg.png'), optimize=True)
    legacy(192).save(os.path.join(outdir, 'ic_launcher.png'), optimize=True)
    legacy(512).save(os.path.join(outdir, 'ic_launcher_512.png'), optimize=True)
    # preview of the adaptive icon as a circle mask (what most launchers show)
    W = 432
    comp = Image.alpha_composite(background(W), foreground(W))
    m = Image.new('L', (W, W), 0)
    ImageDraw.Draw(m).ellipse([W * 0.1, W * 0.1, W * 0.9, W * 0.9], fill=255)
    prev = Image.new('RGBA', (W, W), (255, 255, 255, 0))
    prev.paste(comp, (0, 0), m)
    prev.save(os.path.join(outdir, 'preview_round.png'))


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'build', 'icons'))
    print('icons ok')
