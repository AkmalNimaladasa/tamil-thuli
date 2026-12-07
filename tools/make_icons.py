#!/usr/bin/env python3
# Original icon set for Thuli. No external image assets.
import pathlib, subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'icons'
OUT.mkdir(exist_ok=True)

NAVY = (10, 18, 48, 255)
GOLD = (255, 204, 87, 255)
TEAL = (75, 214, 195, 255)
CREAM = (255, 247, 232, 255)

def tamil_font(size):
    try:
        lines = subprocess.check_output(['fc-list', '-f', '%{file}\n', ':lang=ta'], text=True).splitlines()
        for p in lines:
            p = p.strip()
            if p.lower().endswith(('.ttf', '.otf', '.ttc')) and pathlib.Path(p).exists():
                return ImageFont.truetype(p, size)
    except Exception:
        pass
    return None

def draw_icon(size, maskable=False):
    im = Image.new('RGBA', (size, size), NAVY)
    d = ImageDraw.Draw(im)
    s = size / 512
    cx = cy = size / 2
    outer = 168 * s if maskable else 208 * s
    inner = 138 * s if maskable else 176 * s
    d.ellipse((cx - outer, cy - outer, cx + outer, cy + outer), outline=GOLD, width=max(2, int(8 * s)))
    d.ellipse((cx - inner, cy - inner, cx + inner, cy + inner), fill=GOLD)
    # Kolam dots around the ring.
    for i in range(12):
        import math
        a = i * math.pi / 6
        r = (outer + inner) / 2
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        rad = 5 * s
        d.ellipse((x - rad, y - rad, x + rad, y + rad), fill=TEAL if i % 2 else CREAM)
    f = tamil_font(int(150 * s))
    if f:
        bbox = d.textbbox((0, 0), 'த', font=f)
        w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
        d.text((cx - w / 2 - bbox[0], cy - h / 2 - bbox[1] - 4 * s), 'த', font=f, fill=NAVY)
    else:
        # Fallback: a simple drop mark that survives downscaling.
        d.ellipse((cx - 52 * s, cy - 70 * s, cx + 52 * s, cy + 34 * s), fill=NAVY)
        d.polygon([(cx, cy - 120 * s), (cx - 52 * s, cy - 42 * s), (cx + 52 * s, cy - 42 * s)], fill=NAVY)
    return im

for name, size, mask in [('icon-192.png', 192, False), ('icon-512.png', 512, False),
                          ('maskable-512.png', 512, True), ('apple-touch.png', 180, False)]:
    draw_icon(size, mask).save(OUT / name)
    print(name, (OUT / name).stat().st_size, 'bytes')

(OUT / 'favicon.svg').write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
    '<rect width="64" height="64" rx="16" fill="#0a1230"/>'
    '<circle cx="32" cy="32" r="24" fill="none" stroke="#ffcc57" stroke-width="4"/>'
    '<circle cx="32" cy="32" r="18" fill="#ffcc57"/>'
    '<text x="32" y="41" text-anchor="middle" font-family="Noto Sans Tamil, sans-serif" font-size="26" fill="#0a1230">த</text>'
    '</svg>', encoding='utf-8')
print('favicon.svg written')
