"""Icône logo officiel en border-radius (coins transparents, pas de cadre carré)."""
from __future__ import annotations

from collections import deque
from pathlib import Path
import subprocess

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(
    r"C:\Users\User\.cursor\projects\c-Users-User-Desktop-Projets-Clients-batixpert-master\assets\Logo_BatiXpert_avec_mat_riaux_de_construction__1_-41e39a07-8e21-4644-a2b6-9bdb54969a9b.jpg"
)
ICONS = ROOT / "public" / "icons"
NAVY = np.array([15, 27, 58], dtype=np.uint8)


def fillable(arr: np.ndarray) -> np.ndarray:
    rr = arr[:, :, 0].astype(np.int16)
    gg = arr[:, :, 1].astype(np.int16)
    bb = arr[:, :, 2].astype(np.int16)
    lum = (rr + gg + bb) / 3.0
    chroma = np.maximum(np.maximum(rr, gg), bb) - np.minimum(np.minimum(rr, gg), bb)
    navy = (np.abs(rr - 15) < 40) & (np.abs(gg - 27) < 40) & (np.abs(bb - 58) < 55) & (lum < 100)
    pale = (lum >= 130) & (chroma <= 45)
    very_white = (rr >= 190) & (gg >= 190) & (bb >= 190)
    return navy | pale | very_white


def flood_navy(arr: np.ndarray) -> np.ndarray:
    out = arr.copy()
    ok = fillable(out)
    h, w = out.shape[:2]
    vis = np.zeros((h, w), bool)
    q: deque = deque()
    for x in range(w):
        for y in (0, h - 1):
            if ok[y, x]:
                vis[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if ok[y, x] and not vis[y, x]:
                vis[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not vis[ny, nx] and ok[ny, nx]:
                vis[ny, nx] = True
                q.append((ny, nx))
    out[vis] = NAVY
    return out


def load_logo() -> Image.Image:
    im = np.array(Image.open(SRC).convert("RGB"))
    r, g, b = im[:, :, 0].astype(np.int16), im[:, :, 1].astype(np.int16), im[:, :, 2].astype(np.int16)
    bg = (r >= 200) & (g >= 200) & (b >= 200)
    ys, xs = np.where(~bg)
    crop = im[max(0, ys.min() - 2) : min(im.shape[0], ys.max() + 3), max(0, xs.min() - 2) : min(im.shape[1], xs.max() + 3)]
    crop = flood_navy(crop)
    return Image.fromarray(crop).convert("RGBA")


def rounded_icon(
    logo_rgba: Image.Image,
    size: int,
    fill_ratio: float = 0.98,
    radius_ratio: float = 0.22,
    opaque_bg: bool = False,
) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (*NAVY.tolist(), 255) if opaque_bg else (0, 0, 0, 0))
    max_w = int(size * fill_ratio)
    max_h = int(size * fill_ratio)
    lw, lh = logo_rgba.size
    scale = min(max_w / lw, max_h / lh)
    nw = max(1, int(round(lw * scale)))
    nh = max(1, int(round(lh * scale)))
    resized = logo_rgba.resize((nw, nh), Image.Resampling.LANCZOS)
    rgb = flood_navy(np.array(resized.convert("RGB")))
    resized = Image.fromarray(rgb).convert("RGBA")
    canvas.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)

    if radius_ratio <= 0:
        return canvas

    radius = max(1, int(size * radius_ratio))
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=0.8))

    if opaque_bg:
        # arrondi visible : navy hors du radius (pas de transparence pour maskable splash)
        rounded = Image.new("RGBA", (size, size), (*NAVY.tolist(), 255))
        rounded.paste(canvas, (0, 0), mask)
        return rounded

    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(canvas, (0, 0))
    out.putalpha(mask)
    return out


def main() -> None:
    logo = load_logo()
    ICONS.mkdir(parents=True, exist_ok=True)

    for s in [48, 72, 96, 128, 144, 152, 167, 180, 192, 256, 384, 512, 1024]:
        rounded_icon(logo, s, 0.98, 0.22, opaque_bg=False).save(ICONS / f"icon-{s}.png", optimize=True)

    rounded_icon(logo, 180, 0.98, 0.22, False).save(ICONS / "apple-touch-icon.png", optimize=True)

    for s in (192, 512, 1024):
        # maskable: plein navy + logo safe zone (Android)
        rounded_icon(logo, s, 0.80, 0.0, opaque_bg=True).save(ICONS / f"icon-{s}-maskable.png", optimize=True)

    master = rounded_icon(logo, 1024, 0.98, 0.22, opaque_bg=True)
    master.convert("RGB").save(ICONS / "batixpert-app-icon.jpg", quality=95)
    master.convert("RGB").save(ICONS / "batixpert-app-icon-pro.jpg", quality=95)
    rounded_icon(logo, 1024, 0.98, 0.22, False).save(ICONS / "batixpert-app-icon.png", optimize=True)

    ico = rounded_icon(logo, 256, 0.98, 0.22, True).convert("RGB")
    imgs = [ico.resize(sz, Image.Resampling.LANCZOS) for sz in [(16, 16), (32, 32), (48, 48)]]
    imgs[0].save(ROOT / "public" / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])

    # Splash
    tw, th = 1080, 1920
    canvas = Image.new("RGB", (tw, th), (15, 27, 58))
    icon = rounded_icon(logo, 900, 0.98, 0.22, opaque_bg=True).convert("RGB")
    iw = int(tw * 0.78)
    icon = icon.resize((iw, iw), Image.Resampling.LANCZOS)
    ix, iy = (tw - iw) // 2, int(th * 0.12)
    canvas.paste(icon, (ix, iy))
    d = ImageDraw.Draw(canvas)
    fb = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", int(tw * 0.065))
    fr = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", int(tw * 0.036))
    y = iy + iw + int(th * 0.05)
    bati, xpert = "Bati", "Xpert"
    bb = d.textbbox((0, 0), bati, font=fb)
    xb = d.textbbox((0, 0), xpert, font=fb)
    tot = (bb[2] - bb[0]) + (xb[2] - xb[0])
    x = (tw - tot) // 2
    d.text((x, y), bati, font=fb, fill=(255, 255, 255))
    d.text((x + (bb[2] - bb[0]), y), xpert, font=fb, fill=(249, 115, 22))
    y += int(tw * 0.075)
    line = "Pilotez en toute Sécurité"
    lb = d.textbbox((0, 0), line, font=fr)
    d.text(((tw - (lb[2] - lb[0])) // 2, y), line, font=fr, fill=(226, 232, 240))
    fs = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", int(tw * 0.028))
    copy = "© Créé par A2S.com — Tous droits réservés"
    cb = d.textbbox((0, 0), copy, font=fs)
    d.text(((tw - (cb[2] - cb[0])) // 2, th - int(th * 0.055)), copy, font=fs, fill=(148, 163, 184))

    still = cv2.cvtColor(np.array(canvas), cv2.COLOR_RGB2BGR)
    cv2.imwrite(str(ICONS / "splash-still.jpg"), still, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    raw = ICONS / "_splash_raw.mp4"
    outv = ICONS / "batixpert-app-open.mp4"
    n = int(30 * 4)
    wr = cv2.VideoWriter(str(raw), cv2.VideoWriter_fourcc(*"mp4v"), 30, (tw, th))
    for i in range(n):
        t = i / max(n - 1, 1)
        s = 1.0 + 0.03 * (1 - (1 - t) ** 2)
        nh2, nw2 = int(th * s), int(tw * s)
        big = cv2.resize(still, (nw2, nh2))
        wr.write(big[(nh2 - th) // 2 : (nh2 - th) // 2 + th, (nw2 - tw) // 2 : (nw2 - tw) // 2 + tw])
    wr.release()
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.check_call(
        [ff, "-y", "-i", str(raw), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(outv)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    raw.unlink(missing_ok=True)

    (ICONS / "splash-preview.html").write_text(
        """<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Icône arrondie BatiXpert</title>
<style>
html,body{margin:0;min-height:100%;background:#070d1c;color:#e2e8f0;font-family:system-ui,sans-serif;display:grid;place-items:center}
.wrap{padding:24px;text-align:center}
h1{font-size:1rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#fdba74;margin:0 0 .4rem}
.sub{color:#94a3b8;margin:0 0 1.2rem;font-size:.9rem}
.row{display:flex;gap:28px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.card{padding:16px;width:min(260px,86vw)}
.card h2{margin:0 0 12px;font-size:.85rem;color:#94a3b8;font-weight:600}
.card img{width:100%;display:block;border-radius:22%;background:transparent}
.phone{width:min(300px,86vw);aspect-ratio:9/16;border-radius:36px;overflow:hidden;background:#0f1b3a;box-shadow:0 30px 80px -20px rgba(0,0,0,.75),0 0 0 10px #1e293b,0 0 0 12px #334155}
.phone video{width:100%;height:100%;object-fit:cover;display:block}
</style></head><body>
<div class="wrap">
<h1>Icône border-radius</h1>
<p class="sub">Coins arrondis · transparent · sans cadre carré</p>
<div class="row">
  <div class="card"><h2>Icône app</h2><img src="icon-512.png?v=radius" alt="icon"/></div>
  <div class="phone"><video src="batixpert-app-open.mp4?v=radius" autoplay muted loop playsinline controls></video></div>
</div>
</div></body></html>
""",
        encoding="utf-8",
    )
    print("ok rounded icons")


if __name__ == "__main__":
    main()
