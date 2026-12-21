# Design system — WhatShouldIWear (landing page)

## Token warna (src/app/globals.css)
Satu set token per suasana: dua musim Indonesia (kemarau, hujan) + sejuk (dataran tinggi/malam, suhu < 23°C). GSAP men-tween CSS variable di `<html>` saat cuaca berganti, jadi semua komponen yang memakai `bg-wx`, `text-wx`, dan seterusnya ikut berubah.

| Token | Tailwind | Kemarau | Hujan | Sejuk |
|---|---|---|---|---|
| `--wx-bg` | `bg-wx` | #B4501A | #2C5868 | #566B52 |
| `--wx-deep` | `bg-wx-deep` | #7A3210 | #1A3742 | #384836 |
| `--wx-soft` | `text-wx-soft` | #FFD29E | #BFE3EE | #DCE8C8 |
| `--paper` / `--ink` | `bg-paper` / `text-ink` | #F5F0E8 / #1D1A16 | | |

Sumber nilainya `THEMES` di `src/lib/weather.ts`. Semua `--wx-bg` lolos kontras ≥ 4.5:1 dengan teks putih (`node scripts/check-weather.ts`).

## Tipografi
- Display: Bricolage Grotesque (`font-display`), bold, tracking −0.03em, `clamp()` untuk judul hero
- Body: DM Sans (`font-sans`), 13–15px
- Label: `.eyebrow` (11px, uppercase, tracking 0.18em)

## Komponen
- `.chip`: pilihan bulat/pil, status aktif lewat `aria-pressed="true"` (putih di atas tema)
- `.btn-light`: CTA putih berbentuk pil
- Kartu: `rounded-[28px]` (hero/CTA), `rounded-[24px]` (konten)

## Gerak (GSAP)
- Intro: kartu membesar, lalu nav dan item muncul berurutan (`expo.out`)
- Judul per cuaca: SplitText per kata, naik dari mask baris
- Ganti outfit: foto berbalik seperti kartu (sisi tipis), ditukar, lalu masuk dengan pantulan elastic
- Scroll: `.reveal` per grup, section "Suasana" di-pin dan digeser horizontal (≥768px)
- `prefers-reduced-motion`: semua durasi 0, partikel cuaca diam

## Alur data
Kota (input) → Open-Meteo geocoding + forecast → `classify(code, temp)` → suasana → `OUTFITS[gender][suasana][acara]` → foto outfit timbul + alasan.

## Aset foto outfit
Foto ghost mannequin dibuat dengan Canva AI (latar dihapus), sumbernya di `assets-src/`.
`python scripts/process-outfits.py` membuat `public/outfits/*.webp` (foto), `*-depth.png` (depth map timbul), dan `src/lib/outfit-photos.json`.
Nama file: `<gender>-<cuaca>-<acara>`, misalnya `cewek-hujan-formal` (18 foto: 2 gender × 3 cuaca × 3 acara).

## Latar & depth of field
- Latar hero = foto bokeh per musim (`assets-src/bg/*.jpg` → `public/bg/*.webp`, diblur ulang oleh script). Crossfade 1 detik saat musim berganti.
- Tint `--wx-bg` pekat di kiri/kanan (teks tetap terbaca), terbuka di tengah (outfit).
- Parallax: latar bergeser berlawanan arah kursor (±28px); outfit tetap di bidang fokus.
- Partikel cuaca (`WeatherFx`): bidang fokus z=0, ukuran butir = ukuran dasar + jarak ke fokus × `blur` (lingkaran bokeh). Lapisan depan/belakang lebih tipis.

## Efek tumpuk (sekali) & section netral
- Hero di-pin (GSAP ScrollTrigger, `start: "bottom bottom"`), lalu `#sheet` (lembar netral `bg-paper`, sudut atas membulat) naik menutupinya; hero mengecil ke 0.92 dan `.shade` menggelap 50%. Berlaku di desktop & HP.
- Section Cara Kerja, Suasana, Fitur memakai warna netral: latar `--paper`, kartu putih `border-ink/8`, teks `--ink`; CTA kartu `bg-ink`. Latar bokeh hanya di hero.
- HP: hero diringkas ±1 layar (deskripsi, panah, daftar item & kartu "berikutnya" disembunyikan; kontrol jadi baris chip), Suasana jadi carousel geser horizontal.
