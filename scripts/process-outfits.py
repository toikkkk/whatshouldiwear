"""Olah foto outfit (PNG transparan dari Canva AI) → WebP + depth map untuk efek timbul.

Jalankan dari folder web/:  python scripts/process-outfits.py
Input : assets-src/<cuaca>-<acara>.png
Output: public/outfits/<nama>.webp, public/outfits/<nama>-depth.png, src/lib/outfit-photos.json
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter, label

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "assets-src", ROOT / "public" / "outfits"
OUT.mkdir(parents=True, exist_ok=True)
meta = {}

for f in sorted(SRC.glob("*.png")):
    im = Image.open(f).convert("RGBA")
    W0, H0 = im.size
    a = np.asarray(im)[:, :, 3]
    ys, xs = np.where(a > 12)
    assert len(ys), f"{f.name}: alpha kosong"
    pad = int(0.015 * H0)
    box = (max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad, W0), min(ys.max() + pad, H0))
    im = im.crop(box)
    w, h = im.size
    th = 1400
    im = im.resize((round(w * th / h), th), Image.LANCZOS)
    name = f.stem
    im.save(OUT / f"{name}.webp", "WEBP", quality=88, method=6)
    # versi kecil untuk kartu & mockup (decode jauh lebih ringan saat scroll)
    im.resize((round(im.width * 560 / im.height), 560), Image.LANCZOS).save(OUT / f"{name}-sm.webp", "WEBP", quality=82, method=6)

    # depth: "bantal" dari jarak ke tepi siluet. Smoothstep (bukan sqrt) supaya tepi landai →
    # tidak ada dinding curam yang membuat tekstur tertarik/meleleh saat foto dimiringkan.
    small = im.resize((im.width // 3, im.height // 3), Image.LANCZOS)
    arr = np.asarray(small).astype(np.float32) / 255
    mask = arr[:, :, 3] > 0.5
    dist = distance_transform_edt(mask)
    R = 0.22 * small.width  # torso lebih menggembung dari kaki
    t = np.clip(dist / R, 0, 1)
    pillow = t * t * (3 - 2 * t)
    # bagian kecil yang terpisah (sepatu, topi, tas) hampir datar: bentuknya sudah jelas dari foto
    lab, n = label(mask)
    area = np.bincount(lab.ravel())
    small_part = np.isin(lab, [i for i in range(1, n + 1) if area[i] < 0.06 * mask.sum()])
    pillow = np.where(small_part, pillow * 0.25, pillow)
    depth = gaussian_filter(pillow, 2) * mask
    Image.fromarray((depth * 255).astype(np.uint8), "L").save(OUT / f"{name}-depth.png", optimize=True)

    meta[name] = {"aspect": round(im.width / im.height, 4), "height": round(float((box[3] - box[1]) / H0), 4)}
    print(name, im.size, meta[name])

(ROOT / "src" / "lib" / "outfit-photos.json").write_text(json.dumps(meta, indent=2))

# Latar per musim: foto bokeh dari Canva AI, diperhalus lagi supaya depth of field-nya jelas
BG_OUT = ROOT / "public" / "bg"
BG_OUT.mkdir(parents=True, exist_ok=True)
for f in sorted((SRC / "bg").glob("*.jpg")):
    im = Image.open(f).convert("RGB")
    im = im.resize((1920, round(im.height * 1920 / im.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(7))
    im.save(BG_OUT / f"{f.stem}.webp", "WEBP", quality=80, method=6)
    print("bg", f.stem, im.size)
