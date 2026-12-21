// Susun outfit dari foto-foto baju user (latar transparan) menjadi satu foto + depth map untuk panggung 3D.
// Hanya di browser. Proporsi & depth mengikuti scripts/process-outfits.py supaya terlihat sama dengan outfit contoh.
import { removeIslands } from "./cutout";
import type { StagePhoto } from "./stage-photo";

export type Piece = { id: string; type: string; category: string };

const C = 1300; // tinggi konten acuan (px) untuk outfit lengkap atasan + celana panjang + sepatu
const FRAME_H = 0.93; // tinggi relatif outfit contoh di bingkai panggung

// tinggi tiap bagian relatif terhadap C, menurut jenisnya
const HEIGHT: Record<string, number> = {
  "jas-hujan": 0.5, jaket: 0.38, blazer: 0.38, kardigan: 0.38, hoodie: 0.37, kemeja: 0.36, blus: 0.33, kaos: 0.33,
  "celana-panjang": 0.5, rok: 0.4, "celana-pendek": 0.27, sepatu: 0.1, "sepatu-bot": 0.13,
};
const LONG_COAT = new Set(["jas-hujan"]);

async function load(src: string) {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return img;
}

/** Potong ke kotak piksel yang tidak transparan (foto tanpa latar dipotong ketat seperti di skrip contoh). */
function trim(img: HTMLImageElement) {
  const s = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * s);
  const h = Math.round(img.naturalHeight * s);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, w, h);
  // sisa potongan foto lain (mis. ujung lengan baju di atas celana) dibuang sebelum dipangkas
  const im = g.getImageData(0, 0, w, h);
  removeIslands(im.data, w, h, 0.12);
  g.putImageData(im, 0, 0);
  const a = im.data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (a[(y * w + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return { src: c as CanvasImageSource, sx: 0, sy: 0, sw: w, sh: h, topSpan: 1, bottomSpan: 1 };
  // lebar bagian tak transparan di pita atas (pinggang celana) & pita bawah (ujung bawah atasan), relatif ke lebar potongan
  const span = (from: number, to: number) => {
    let lo = w, hi = -1;
    for (let y = Math.max(y0, from); y <= Math.min(y1, to); y++)
      for (let x = x0; x <= x1; x++)
        if (a[(y * w + x) * 4 + 3] > 60) {
          if (x < lo) lo = x;
          if (x > hi) hi = x;
        }
    return hi < 0 ? 1 : (hi - lo + 1) / (x1 - x0 + 1);
  };
  const band = Math.max(2, Math.round((y1 - y0) * 0.06));
  return { src: c as CanvasImageSource, sx: x0, sy: y0, sw: x1 - x0 + 1, sh: y1 - y0 + 1, topSpan: span(y0, y0 + band), bottomSpan: span(y1 - band, y1) };
}

const toUrl = (c: HTMLCanvasElement) => new Promise<string>((res, rej) => c.toBlob((b) => (b ? res(URL.createObjectURL(b)) : rej(new Error("canvas kosong"))), "image/png"));

/** Gabungkan luaran/atasan, bawahan, dan alas kaki. `src(id)` = URL foto same-origin. */
export async function composeOutfit(parts: { upper: Piece; bottom: Piece; shoes: Piece | null }, src: (id: string) => string): Promise<StagePhoto> {
  const list = [parts.upper, parts.bottom, parts.shoes].filter(Boolean) as Piece[];
  const imgs = await Promise.all(list.map((p) => load(src(p.id)).then(trim)));
  const [up, bot, sh] = imgs;

  // ukuran tiap bagian dari tinggi target, lebar ikut rasio foto (dibatasi supaya tidak melebar berlebihan)
  const size = (t: ReturnType<typeof trim>, p: Piece) => {
    let h = (HEIGHT[p.type] ?? 0.35) * C;
    let w = (t.sw / t.sh) * h;
    const maxW = p.category === "alas-kaki" ? 0.3 * C : 0.62 * C;
    if (w > maxW) [w, h] = [maxW, (maxW * t.sh) / t.sw];
    return { w, h };
  };
  const U = size(up, parts.upper);
  const B = size(bot, parts.bottom);
  // bawahan tidak boleh lebih lebar dari atasan (pinggang lebih ramping; tidak menyembul di sisi jas panjang)
  const maxB = U.w * (LONG_COAT.has(parts.upper.type) ? 0.78 : 0.92);
  if (B.w > maxB) [B.w, B.h] = [maxB, (B.h * maxB) / B.w];
  // pinggang bawahan harus tersembunyi di balik ujung bawah atasan (yang lebih sempit dari lebar lengan)
  const hem = U.w * up.bottomSpan * 0.94;
  const waist = B.w * bot.topSpan;
  if (waist > hem) [B.w, B.h] = [(B.w * hem) / waist, (B.h * hem) / waist];
  const S = sh && parts.shoes ? size(sh, parts.shoes) : null;

  // atasan menutup pinggang celana; jas panjang menutup lebih banyak
  const yB = U.h * (LONG_COAT.has(parts.upper.type) ? 0.58 : 0.86);
  const yS = yB + B.h + 0.02 * C;
  const total = S ? yS + S.h : yB + B.h;
  const pad = Math.round(0.015 * total);
  const W = Math.ceil(Math.max(U.w, B.w, S?.w ?? 0) + pad * 2);
  const H = Math.ceil(total + pad * 2);

  const map = document.createElement("canvas");
  map.width = W;
  map.height = H;
  const g = map.getContext("2d")!;
  const draw = (t: ReturnType<typeof trim>, s: { w: number; h: number }, y: number) => g.drawImage(t.src, t.sx, t.sy, t.sw, t.sh, (W - s.w) / 2, pad + y, s.w, s.h);
  if (S && sh) draw(sh, S, yS);
  draw(bot, B, yB);
  draw(up, U, 0);

  // depth "bantal": siluet diburamkan → smoothstep → dikalikan siluet; sepatu hampir datar
  const k = 3;
  const dw = Math.max(1, Math.round(W / k));
  const dh = Math.max(1, Math.round(H / k));
  const mask = document.createElement("canvas");
  mask.width = dw;
  mask.height = dh;
  const mg = mask.getContext("2d", { willReadFrequently: true })!;
  mg.drawImage(map, 0, 0, dw, dh);
  const alpha = mg.getImageData(0, 0, dw, dh).data;
  const blur = document.createElement("canvas");
  blur.width = dw;
  blur.height = dh;
  const bg = blur.getContext("2d", { willReadFrequently: true })!;
  bg.fillStyle = "#000";
  bg.fillRect(0, 0, dw, dh);
  bg.filter = `blur(${Math.round(0.11 * dw)}px)`; // ≈ R/2 dengan R = 0.22 × lebar
  // siluet putih: gambar peta lalu warnai putih di area tak transparan
  const sil = document.createElement("canvas");
  sil.width = dw;
  sil.height = dh;
  const sg = sil.getContext("2d")!;
  sg.drawImage(map, 0, 0, dw, dh);
  sg.globalCompositeOperation = "source-in";
  sg.fillStyle = "#fff";
  sg.fillRect(0, 0, dw, dh);
  bg.drawImage(sil, 0, 0);
  bg.filter = "none";
  const b = bg.getImageData(0, 0, dw, dh);
  const shoeTop = S ? (pad + yS) / k : Infinity;
  for (let i = 0; i < dw * dh; i++) {
    const inside = alpha[i * 4 + 3] > 127;
    const t = Math.min(1, Math.max(0, (b.data[i * 4] / 255 - 0.5) * 2));
    let d = inside ? t * t * (3 - 2 * t) : 0;
    if (Math.floor(i / dw) >= shoeTop) d *= 0.25;
    const v = Math.round(d * 255);
    b.data[i * 4] = b.data[i * 4 + 1] = b.data[i * 4 + 2] = v;
    b.data[i * 4 + 3] = 255;
  }
  bg.putImageData(b, 0, 0);

  const [mapUrl, depthUrl] = await Promise.all([toUrl(map), toUrl(blur)]);
  return { id: `lemari:${list.map((p) => p.id).join("+")}`, map: mapUrl, depth: depthUrl, aspect: W / H, height: FRAME_H * Math.min(1, Math.sqrt(total / C)) }; // outfit pendek (celana pendek) tidak mengecil terlalu jauh
}
