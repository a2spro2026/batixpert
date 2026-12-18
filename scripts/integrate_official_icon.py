"""
Intègre exclusivement le logo officiel BatiXpert (image de référence).
Aucune régénération IA, aucune déformation, aucun texte ajouté sur le logo.
"""
from __future__ import annotations

from pathlib import Path
import shutil
import subprocess

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(
    r"C:\Users\User\.cursor\projects\c-Users-User-Desktop-Projets-Clients-batixpert-master\assets\Logo_BatiXpert_avec_mat_riaux_de_construction__1_-41e39a07-8e21-4644-a2b6-9bdb54969a9b.jpg"
)
ICONS = ROOT / "public" / "icons"
NAVY_RGB = (15, 27, 58)  # aligné fond logo / #0f1b3a
NAVY_BGR = np.array([58, 27, 15], dtype=np.uint8)


def load_official() -> Image.Image:
    if not SRC.exists():
        raise SystemExit(f"Logo officiel introuvable: {SRC}")
    # Copie canonique intacte
    ICONS.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SRC, ICONS / "logo-officiel-source.jpg")
    return Image.open(SRC).convert("RGB")


def crop_white_margins(im: Image.Image) -> Image.Image:
    """Retire le fond blanc autour + coins hors bordure arrondie — sans étirer le logo."""
    a = np.array(im)
    mask = ~((a[:, :, 0] >= 245) & (a[:, :, 1] >= 245) & (a[:, :, 2] >= 245))
    ys, xs = np.where(mask)
    if len(xs) == 0:
        return im
    y0 = max(0, int(ys.min()) - 1)
    y1 = min(im.height, int(ys.max()) + 2)
    x0 = max(0, int(xs.min()) - 1)
    x1 = min(im.width, int(xs.max()) + 2)
    cropped = np.array(im.crop((x0, y0, x1, y1)))
    # coins blancs hors du squircle → navy (pixels logo non blancs inchangés)
    white = (cropped[:, :, 0] >= 235) & (cropped[:, :, 1] >= 235) & (cropped[:, :, 2] >= 235)
    cropped[white] = NAVY_RGB
    return Image.fromarray(cropped)


def fit_on_square(logo: Image.Image, size: int, content_ratio: float = 0.92) -> Image.Image:
    """
    Place le logo dans un carré navy, ratio préservé (pas d'étirement).
    content_ratio < 1 = zone de sécurité (maskable Android ~0.80).
    """
    canvas = Image.new("RGB", (size, size), NAVY_RGB)
    max_w = int(size * content_ratio)
    max_h = int(size * content_ratio)
    lw, lh = logo.size
    scale = min(max_w / lw, max_h / lh)
    nw = max(1, int(round(lw * scale)))
    nh = max(1, int(round(lh * scale)))
    # LANCZOS = netteté hi-res, pas de déformation
    resized = logo.resize((nw, nh), Image.Resampling.LANCZOS)
    x = (size - nw) // 2
    y = (size - nh) // 2
    canvas.paste(resized, (x, y))
    return canvas


def export_png(im: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, format="PNG", optimize=True)


def build_favicon(master_512: Image.Image) -> None:
    ico_sizes = [(16, 16), (32, 32), (48, 48)]
    images = [master_512.resize(s, Image.Resampling.LANCZOS) for s in ico_sizes]
    out = ROOT / "public" / "favicon.ico"
    images[0].save(out, format="ICO", sizes=ico_sizes)


def build_splash(master: Image.Image) -> None:
    """Splash 9:16 : logo officiel intact + message Bienvenue déjà validé (hors logo)."""
    tw, th = 1080, 1920
    canvas = Image.new("RGB", (tw, th), NAVY_RGB)
    # Logo centré, largeur ~86%, ratio préservé
    max_w = int(tw * 0.86)
    lw, lh = master.size
    scale = max_w / lw
    nw, nh = int(round(lw * scale)), int(round(lh * scale))
    logo = master.resize((nw, nh), Image.Resampling.LANCZOS)
    ix, iy = (tw - nw) // 2, int(th * 0.10)
    canvas.paste(logo, (ix, iy))

    # Texte hors logo (demandé précédemment pour le splash)
    draw = ImageDraw.Draw(canvas)
    fb = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", int(tw * 0.065))
    fr = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", int(tw * 0.036))
    y = iy + nh + int(th * 0.045)
    orange = (249, 115, 22)
    muted = (203, 213, 225)
    welcome = "Bienvenue"
    wb = draw.textbbox((0, 0), welcome, font=fb)
    draw.text(((tw - (wb[2] - wb[0])) // 2, y), welcome, font=fb, fill=orange)
    y += int(tw * 0.08)
    for line in ("Heureux de vous accompagner", "sur chacun de vos chantiers."):
        lb = draw.textbbox((0, 0), line, font=fr)
        draw.text(((tw - (lb[2] - lb[0])) // 2, y), line, font=fr, fill=muted)
        y += int(tw * 0.05)

    still = cv2.cvtColor(np.array(canvas), cv2.COLOR_RGB2BGR)
    cv2.imwrite(str(ICONS / "splash-still.jpg"), still, [int(cv2.IMWRITE_JPEG_QUALITY), 92])

    raw = ICONS / "_splash_raw.mp4"
    out = ICONS / "batixpert-app-open.mp4"
    n = int(30 * 4.0)
    wr = cv2.VideoWriter(str(raw), cv2.VideoWriter_fourcc(*"mp4v"), 30, (tw, th))
    for i in range(n):
        t = i / max(n - 1, 1)
        s = 1.0 + 0.03 * (1 - (1 - t) ** 2)
        nh2, nw2 = int(th * s), int(tw * s)
        big = cv2.resize(still, (nw2, nh2), interpolation=cv2.INTER_LINEAR)
        wr.write(big[(nh2 - th) // 2 : (nh2 - th) // 2 + th, (nw2 - tw) // 2 : (nw2 - tw) // 2 + tw])
    wr.release()
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.check_call(
        [
            ff,
            "-y",
            "-i",
            str(raw),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            "-an",
            str(out),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    raw.unlink(missing_ok=True)


def write_preview() -> None:
    (ICONS / "splash-preview.html").write_text(
        """<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Logo officiel BatiXpert</title>
<style>
html,body{margin:0;min-height:100%;background:#070d1c;color:#e2e8f0;font-family:system-ui,sans-serif;display:grid;place-items:center}
.wrap{padding:24px;text-align:center;max-width:960px}
h1{font-size:1rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#fdba74;margin:0 0 .5rem}
.sub{color:#94a3b8;font-size:.9rem;margin:0 0 1.2rem}
.row{display:flex;gap:24px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.card{background:#0a1628;border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:16px;width:min(280px,86vw)}
.card h2{margin:0 0 12px;font-size:.85rem;color:#94a3b8;font-weight:600}
.card img{width:100%;border-radius:18%;display:block;background:#0f1b3a}
.phone{width:min(300px,86vw);aspect-ratio:9/16;border-radius:36px;overflow:hidden;background:#0f1b3a;box-shadow:0 30px 80px -20px rgba(0,0,0,.75),0 0 0 10px #1e293b,0 0 0 12px #334155}
.phone video{width:100%;height:100%;object-fit:cover;display:block}
</style></head><body>
<div class="wrap">
<h1>Logo officiel intégré</h1>
<p class="sub">Image de référence exclusive · sans régénération · sans déformation</p>
<div class="row">
  <div class="card"><h2>Icône 512 (any)</h2><img src="icon-512.png?v=officiel" alt="icon-512"/></div>
  <div class="card"><h2>Maskable 512</h2><img src="icon-512-maskable.png?v=officiel" alt="maskable"/></div>
  <div class="phone"><video src="batixpert-app-open.mp4?v=officiel" autoplay muted loop playsinline controls></video></div>
</div>
</div></body></html>
""",
        encoding="utf-8",
    )


def main() -> None:
    official = load_official()
    print(f"source={official.size} mode={official.mode}")
    cropped = crop_white_margins(official)
    print(f"cropped={cropped.size}")

    # Master JPEG (aperçu / splash source) — logo seul, ratio préservé dans carré
    master_1024 = fit_on_square(cropped, 1024, content_ratio=0.94)
    master_1024.save(ICONS / "batixpert-app-icon.jpg", quality=95, optimize=True)
    master_1024.save(ICONS / "batixpert-app-icon-pro.jpg", quality=95, optimize=True)

    # PWA / Android-like sizes
    sizes_any = [48, 72, 96, 128, 144, 152, 167, 180, 192, 256, 384, 512, 1024]
    for s in sizes_any:
        export_png(fit_on_square(cropped, s, 0.94), ICONS / f"icon-{s}.png")

    # Maskable : zone de sécurité ~80 % (adaptive Android)
    for s in (192, 512, 1024):
        export_png(fit_on_square(cropped, s, 0.80), ICONS / f"icon-{s}-maskable.png")

    # Apple touch
    export_png(fit_on_square(cropped, 180, 0.94), ICONS / "apple-touch-icon.png")

    build_favicon(fit_on_square(cropped, 256, 0.94))
    build_splash(master_1024)
    write_preview()

    print("OK icons + splash + favicon")
    print("manifest targets: icon-192.png, icon-512.png, *-maskable.png")


if __name__ == "__main__":
    main()
