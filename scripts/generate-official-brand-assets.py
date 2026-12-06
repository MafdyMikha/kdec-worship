#!/usr/bin/env python3
"""Build web and PWA assets from the official Kasr El Dobara logo.

Source of truth: src/assets/kdec-logo.jpg (900x900, one Dobara-blue colour on
white). The mark's geometry always comes from those original pixels and is
never traced, redrawn, distorted or restyled.

Outputs
- Plate files (public/brand/kdec-official-mark-*): the original pixels on their
  own white ground, for print, QR cards, PDFs and the offline page.
- Transparent files (public/brand/kdec-mark-*, kdec-tower-*): the mark's ink
  extracted as an alpha channel from the original pixels, filled with the
  official blue rgb(7,95,143) or with white for dark surfaces. Re-applying the
  single official colour also removes the JPEG's edge noise.
- The tower (kdec-tower-*) is the part of the mark above the Arabic wordmark,
  for sizes too small for the wordmark to be read.
- App icons (public/icons/kdec-official-v7-*): the white mark on a Dobara-blue
  tile.

Run from the repository root:  python3 scripts/generate-official-brand-assets.py
Requires Pillow.
"""
import base64
import io
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'src/assets/kdec-logo.jpg'
WHITE = (255, 255, 255)
BLUE = (7, 95, 143)          # measured from the source artwork
BLUE_LIGHT = (12, 112, 166)  # top light of the icon tile
BLUE_DEEP = (5, 74, 112)     # base of the icon tile
SUPERSAMPLE = 4

logo = Image.open(SOURCE).convert('RGB')
mask = logo.convert('L').point(lambda v: 255 if v < 235 else 0)
left, top, right, bottom = mask.getbbox()
content = logo.crop((left, top, right, bottom))

# The tower ends where the first fully empty row appears below the cross.
red = logo.getchannel('R')
tower_bottom = next(y for y in range(top + 1, bottom) if red.crop((left, y, right, y + 1)).getextrema()[0] > 200)


def ink_alpha(region):
    """Alpha from the original pixels: 0 on the white ground, 255 on full ink.

    The red channel separates Dobara blue (R=7) from white (R=255) best. The
    region is enlarged first so edges stay smooth when the result is reduced.
    """
    big = region.resize((region.width * SUPERSAMPLE, region.height * SUPERSAMPLE), Image.LANCZOS)
    r = big.getchannel('R')
    # Linear map 255→0, 7→255, then a gentle contrast curve that drops JPEG haze
    # without moving the edges.
    lut = []
    for v in range(256):
        a = min(1, max(0, (255 - v) / 248))
        a = min(1, max(0, (a - .1) / .8))
        a = a * a * (3 - 2 * a)
        lut.append(round(a * 255))
    return r.point(lut)


def tinted(alpha, colour):
    layer = Image.new('RGBA', alpha.size, colour + (0,))
    layer.putalpha(alpha)
    return layer


def fit(image, height):
    width = max(1, round(image.width * height / image.height))
    return image.resize((width, height), Image.LANCZOS)


def save_png(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, 'PNG', optimize=True)


def save_webp(image, path):
    image.save(path, 'WEBP', quality=94, method=6)


brand = ROOT / 'public/brand'
icons = ROOT / 'public/icons'
public = ROOT / 'public'

# ── Plate files (unchanged artwork on its own white ground) ─────────────────
pad = 36
portrait = logo.crop((max(0, left - pad), max(0, top - pad), min(900, right + pad), min(900, bottom + pad)))
for height in (160, 320, 640):
    resized = fit(portrait, height)
    save_png(resized.convert('RGB'), brand / f'kdec-official-mark-{height}.png')
    save_webp(resized, brand / f'kdec-official-mark-{height}.webp')

# ── Transparent marks ────────────────────────────────────────────────────────
full_alpha = ink_alpha(content)
tower_alpha = ink_alpha(logo.crop((left, top, right, tower_bottom)))
# Trim the tower to its own ink.
tower_alpha = tower_alpha.crop(tower_alpha.getbbox())

variants = {'mark': (full_alpha, (240, 480, 960)), 'tower': (tower_alpha, (96, 192, 384))}
for name, (alpha, heights) in variants.items():
    for tone, colour in (('blue', BLUE), ('white', WHITE)):
        art = tinted(alpha, colour)
        for height in heights:
            out = fit(art, height)
            save_webp(out, brand / f'kdec-{name}-{tone}-{height}.webp')


# ── App icons: white mark on a Dobara-blue tile ──────────────────────────────
def tile(size, rounded=False):
    """A softly lit blue tile: a vertical gradient, opaque unless rounded."""
    gradient = Image.new('RGB', (1, 256))
    for y in range(256):
        t = y / 255
        c = [round(BLUE_LIGHT[i] + (BLUE_DEEP[i] - BLUE_LIGHT[i]) * t) for i in range(3)]
        gradient.putpixel((0, y), tuple(c))
    base = gradient.resize((size, size), Image.BICUBIC).convert('RGBA')
    if rounded:
        corner = Image.new('L', (size * SUPERSAMPLE, size * SUPERSAMPLE), 0)
        ImageDraw.Draw(corner).rounded_rectangle((0, 0, corner.width - 1, corner.height - 1), radius=round(corner.width * .22), fill=255)
        base.putalpha(corner.resize((size, size), Image.LANCZOS))
    return base


def icon(size, alpha, height_ratio=None, safe_radius_ratio=None, rounded=False):
    canvas = tile(size, rounded)
    w, h = alpha.size
    if safe_radius_ratio is not None:
        scale = size * safe_radius_ratio / (((w / 2) ** 2 + (h / 2) ** 2) ** .5)
    else:
        scale = size * height_ratio / h
    art = tinted(alpha, WHITE).resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    # Optical centre: sit the mark slightly above the geometric middle.
    x = (size - art.width) // 2
    y = (size - art.height) // 2 - round(size * .01)
    canvas.alpha_composite(art, (x, y))
    return canvas if rounded else canvas.convert('RGB')


save_png(icon(192, full_alpha, .7), icons / 'kdec-official-v7-192.png')
save_png(icon(512, full_alpha, .7), icons / 'kdec-official-v7-512.png')
save_png(icon(180, full_alpha, .7), icons / 'kdec-official-v7-apple-180.png')
save_png(icon(512, full_alpha, safe_radius_ratio=.36), icons / 'kdec-official-v7-maskable-512.png')
save_png(icon(64, tower_alpha, .78, rounded=True), icons / 'kdec-official-v7-favicon.png')

# Legacy root URLs requested by older installs and bookmarks.
save_png(icon(192, full_alpha, .7), public / 'app-icon-192.png')
save_png(icon(512, full_alpha, .7), public / 'app-icon-512.png')
save_png(icon(512, full_alpha, safe_radius_ratio=.36), public / 'app-icon-maskable-512.png')
save_png(icon(180, full_alpha, .7), public / 'apple-touch-icon.png')
save_png(icon(64, tower_alpha, .78, rounded=True), public / 'favicon.png')
buffer = io.BytesIO()
icon(128, tower_alpha, .78, rounded=True).save(buffer, 'PNG', optimize=True)
(public / 'favicon.svg').write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,'
    + base64.b64encode(buffer.getvalue()).decode() + '"/></svg>\n')

print('mark bbox', (left, top, right, bottom), 'tower bottom', tower_bottom,
      'mark', full_alpha.size, 'tower', tower_alpha.size)
