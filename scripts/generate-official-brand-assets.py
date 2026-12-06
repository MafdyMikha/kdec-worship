#!/usr/bin/env python3
"""Build web and PWA assets from the official Kasr El Dobara logo.

Source of truth: src/assets/kdec-logo.jpg (900x900, blue mark on white).
Every output is a crop and/or resample of those original pixels placed on the
logo's own white ground. Nothing is traced, redrawn, recoloured or filtered.

Run from the repository root:  python3 scripts/generate-official-brand-assets.py
Requires Pillow.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'src/assets/kdec-logo.jpg'
WHITE = (255, 255, 255)

logo = Image.open(SOURCE).convert('RGB')
# Bounding box of the mark (any pixel noticeably darker than the white ground).
mask = logo.convert('L').point(lambda v: 255 if v < 235 else 0)
left, top, right, bottom = mask.getbbox()
content = logo.crop((left, top, right, bottom))


def place(canvas_size, content_height_ratio=None, safe_radius_ratio=None):
    """Centre the original mark on a white square without altering it."""
    w, h = content.size
    if safe_radius_ratio is not None:
        # Fit the mark's bounding box inside a centred circle (maskable icons).
        half_diag = ((w / 2) ** 2 + (h / 2) ** 2) ** 0.5
        scale = canvas_size * safe_radius_ratio / half_diag
    else:
        scale = canvas_size * content_height_ratio / h
    size = (max(1, round(w * scale)), max(1, round(h * scale)))
    mark = content.resize(size, Image.LANCZOS)
    canvas = Image.new('RGB', (canvas_size, canvas_size), WHITE)
    canvas.paste(mark, ((canvas_size - size[0]) // 2, (canvas_size - size[1]) // 2))
    return canvas


def save_png(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, 'PNG', optimize=True)


icons = ROOT / 'public/icons'
save_png(place(192, .8), icons / 'kdec-official-v6-192.png')
save_png(place(512, .8), icons / 'kdec-official-v6-512.png')
save_png(place(180, .8), icons / 'kdec-official-v6-apple-180.png')
save_png(place(64, .9), icons / 'kdec-official-v6-favicon.png')
save_png(place(512, safe_radius_ratio=.38), icons / 'kdec-official-v6-maskable-512.png')

# Interface artwork: a tight portrait crop with a little white breathing room.
brand = ROOT / 'public/brand'
pad = 36
portrait = logo.crop((max(0, left - pad), max(0, top - pad), min(900, right + pad), min(900, bottom + pad)))
for height in (160, 320, 640):
    width = round(portrait.width * height / portrait.height)
    resized = portrait.resize((width, height), Image.LANCZOS)
    save_png(resized, brand / f'kdec-official-mark-{height}.png')
    resized.save(brand / f'kdec-official-mark-{height}.webp', 'WEBP', quality=92, method=6)

print('mark bbox', (left, top, right, bottom), 'portrait', portrait.size)

# Legacy root URLs requested by older installs and bookmarks.
public = ROOT / 'public'
save_png(place(192, .8), public / 'app-icon-192.png')
save_png(place(512, .8), public / 'app-icon-512.png')
save_png(place(512, safe_radius_ratio=.38), public / 'app-icon-maskable-512.png')
save_png(place(180, .8), public / 'apple-touch-icon.png')
favicon = place(64, .9)
save_png(favicon, public / 'favicon.png')
import base64, io
buffer = io.BytesIO(); place(128, .9).save(buffer, 'PNG', optimize=True)
(public / 'favicon.svg').write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,'
    + base64.b64encode(buffer.getvalue()).decode() + '"/></svg>\n')
