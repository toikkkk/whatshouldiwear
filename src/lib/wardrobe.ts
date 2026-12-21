// Label baju di lemari + skor hangat. Aturan sama dengan section "Lemari: label baju" di design system.
// Tanpa alias path supaya bisa dicek langsung dengan `node scripts/check-wardrobe.ts`.

export const CATEGORIES = ["atasan", "luaran", "bawahan", "alas-kaki"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, string> = { atasan: "Atasan", luaran: "Luaran", bawahan: "Bawahan", "alas-kaki": "Alas kaki" };

export const MATERIALS = ["katun", "linen", "rajut", "fleece", "wol", "denim", "nylon", "pvc", "kulit", "kanvas", "karet"] as const;
export type Material = (typeof MATERIALS)[number];
export const MATERIAL_LABEL: Record<Material, string> = {
  katun: "Katun", linen: "Linen", rajut: "Rajut", fleece: "Fleece", wol: "Wol", denim: "Denim",
  nylon: "Nylon", pvc: "PVC", kulit: "Kulit", kanvas: "Kanvas", karet: "Karet",
};

export const THICKNESS = ["tipis", "sedang", "tebal"] as const;
export type Thickness = (typeof THICKNESS)[number];
export const SLEEVES = ["pendek", "panjang"] as const;
export type Sleeve = (typeof SLEEVES)[number];
export const FORMALITY = ["santai", "kampus", "formal"] as const;
export type Formality = (typeof FORMALITY)[number];

export type TypeDefault = {
  label: string;
  category: Category;
  material: Material;
  thickness: Thickness | null;
  sleeve: Sleeve | null;
  formality: Formality[];
  waterproof: boolean;
  warmth: number | null; // nilai dasar 1–5; alas kaki tidak punya skor
};

export const TYPES = {
  kaos: { label: "Kaos", category: "atasan", material: "katun", thickness: "tipis", sleeve: "pendek", formality: ["santai"], waterproof: false, warmth: 2 },
  kemeja: { label: "Kemeja", category: "atasan", material: "katun", thickness: "tipis", sleeve: "panjang", formality: ["kampus", "formal"], waterproof: false, warmth: 3 },
  blus: { label: "Blus", category: "atasan", material: "katun", thickness: "tipis", sleeve: "pendek", formality: ["kampus"], waterproof: false, warmth: 2 },
  hoodie: { label: "Hoodie", category: "atasan", material: "fleece", thickness: "tebal", sleeve: "panjang", formality: ["santai"], waterproof: false, warmth: 4 },
  kardigan: { label: "Kardigan", category: "luaran", material: "rajut", thickness: "sedang", sleeve: "panjang", formality: ["kampus"], waterproof: false, warmth: 4 },
  jaket: { label: "Jaket", category: "luaran", material: "nylon", thickness: "sedang", sleeve: "panjang", formality: ["santai"], waterproof: false, warmth: 4 },
  blazer: { label: "Blazer", category: "luaran", material: "wol", thickness: "sedang", sleeve: "panjang", formality: ["formal"], waterproof: false, warmth: 3 },
  "jas-hujan": { label: "Jas hujan", category: "luaran", material: "pvc", thickness: "sedang", sleeve: "panjang", formality: ["santai"], waterproof: true, warmth: 3 },
  "celana-panjang": { label: "Celana panjang", category: "bawahan", material: "katun", thickness: "sedang", sleeve: null, formality: ["kampus"], waterproof: false, warmth: 3 },
  "celana-pendek": { label: "Celana pendek", category: "bawahan", material: "katun", thickness: "tipis", sleeve: null, formality: ["santai"], waterproof: false, warmth: 1 },
  rok: { label: "Rok", category: "bawahan", material: "katun", thickness: "tipis", sleeve: null, formality: ["kampus"], waterproof: false, warmth: 2 },
  sepatu: { label: "Sepatu", category: "alas-kaki", material: "kanvas", thickness: null, sleeve: null, formality: ["santai"], waterproof: false, warmth: null },
  "sepatu-bot": { label: "Sepatu bot", category: "alas-kaki", material: "karet", thickness: null, sleeve: null, formality: ["santai"], waterproof: true, warmth: null },
} satisfies Record<string, TypeDefault>;
export type TypeId = keyof typeof TYPES;
export const TYPE_IDS = Object.keys(TYPES) as TypeId[];

// linen lebih adem; denim, wol, fleece lebih hangat. Dihitung relatif ke bahan bawaan jenisnya.
const MATERIAL_ADJ: Partial<Record<Material, number>> = { linen: -1, denim: 1, wol: 1, fleece: 1 };
const THICK_ADJ: Record<Thickness, number> = { tipis: -1, sedang: 0, tebal: 1 };

export function warmthScore(type: TypeId, material: Material, thickness: Thickness | null): number | null {
  const d: TypeDefault = TYPES[type];
  if (d.warmth === null) return null;
  const m = (MATERIAL_ADJ[material] ?? 0) - (MATERIAL_ADJ[d.material] ?? 0);
  const t = thickness && d.thickness ? THICK_ADJ[thickness] - THICK_ADJ[d.thickness] : 0;
  return Math.min(5, Math.max(1, d.warmth + m + t));
}

export type ItemInput = {
  name: string;
  type: TypeId;
  material: Material;
  thickness: Thickness | null;
  sleeve: Sleeve | null;
  formality: Formality[];
  waterproof: boolean;
};

/** Validasi data dari browser (batas kepercayaan). Mengembalikan pesan error atau data yang sudah bersih. */
export function parseItem(raw: unknown): { ok: true; item: ItemInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Data baju tidak valid." };
  const r = raw as Record<string, unknown>;
  const type = r.type as TypeId;
  if (!TYPE_IDS.includes(type)) return { ok: false, error: "Jenis baju tidak dikenal." };
  const d: TypeDefault = TYPES[type];
  const material = r.material as Material;
  if (!MATERIALS.includes(material)) return { ok: false, error: "Bahan tidak dikenal." };
  const thickness = d.thickness === null ? null : (r.thickness as Thickness);
  if (thickness !== null && !THICKNESS.includes(thickness)) return { ok: false, error: "Ketebalan tidak dikenal." };
  const sleeve = d.sleeve === null ? null : (r.sleeve as Sleeve);
  if (sleeve !== null && !SLEEVES.includes(sleeve)) return { ok: false, error: "Panjang lengan tidak dikenal." };
  const formality = Array.isArray(r.formality) ? (r.formality as Formality[]).filter((f) => FORMALITY.includes(f)) : [];
  if (!formality.length) return { ok: false, error: "Pilih minimal satu acara." };
  const name = typeof r.name === "string" ? r.name.trim().slice(0, 60) : "";
  return {
    ok: true,
    item: { name: name || d.label, type, material, thickness, sleeve, formality: [...new Set(formality)], waterproof: r.waterproof === true },
  };
}

// ---------- Saran outfit dari lemari user ----------
// Cuaca & acara ditulis ulang di sini (bukan impor dari weather.ts) agar file ini tetap bisa dicek langsung dengan node.
// Outfit dinilai UTUH (atasan × luaran × bawahan × alas kaki), bukan per bagian, supaya lapisan, warna & acara saling cocok.
export type Season = "kemarau" | "hujan" | "sejuk";

export type Hsl = { h: number; s: number; l: number };
export type PickItem = { id: string; name: string; type: string; category: string; material: string; warmth: number | null; waterproof: boolean; formality: string[] };
export type PickContext = { season: Season; event: Formality; temp?: number | null; colors?: Record<string, Hsl> };
export type PickedOutfit<T extends PickItem> = { outer: T | null; top: T | null; bottom: T; shoes: T | null; variants: number; notes: string[] };

/** Skor hangat ideal dari suhu (°C). Tanpa suhu live → nilai khas musimnya (hujan di Indonesia tetap hangat). */
export function targetWarmth(season: Season, temp?: number | null) {
  if (temp == null) return { kemarau: 1.5, hujan: 2.4, sejuk: 4.2 }[season];
  return Math.min(5, Math.max(1, 1 + (31 - temp) / 3.5));
}

const ABSORBENT = new Set(["fleece", "rajut", "wol", "denim"]); // berat & lama kering kalau basah
const STYLE: Record<Formality, Record<string, number>> = {
  santai: { kaos: 0.4, hoodie: 0.3, "celana-pendek": 0.3, sepatu: 0.2 },
  kampus: { kemeja: 1.2, blus: 1.1, kardigan: 0.5, "celana-panjang": 0.4, rok: 0.3, kaos: -0.2, hoodie: -0.4, "celana-pendek": -1.5, "jas-hujan": -0.3 },
  formal: { kemeja: 1.2, blus: 1, blazer: 0.6, "celana-panjang": 0.6, rok: 0.6, kaos: -1.5, hoodie: -2.5, jaket: -1.2, "celana-pendek": -3, "sepatu-bot": -1.5 },
};

function itemScore(it: PickItem, ctx: PickContext) {
  let s = it.formality.includes(ctx.event) ? 0 : -5;
  s += STYLE[ctx.event][it.type] ?? 0;
  if (ctx.season === "hujan") {
    if (it.category === "bawahan" && ABSORBENT.has(it.material)) s -= 1.2;
    if (it.type === "rok") s -= 0.6; // ujung rok panjang basah kena cipratan
    if (it.category === "alas-kaki") s += it.waterproof ? 1.5 : it.material === "kanvas" ? -0.8 : 0;
  } else if (it.type === "sepatu-bot") s -= 2; // bot karet hanya masuk akal saat hujan
  if (ctx.season === "kemarau" && it.type === "hoodie") s -= 2;
  return s;
}

const isShell = (o: PickItem) => o.type === "jas-hujan" || (o.waterproof && (o.warmth ?? 3) <= 3);
const loud = (c?: Hsl) => !!c && c.s > 0.38 && c.l > 0.18 && c.l < 0.82;
const hueGap = (a: Hsl, b: Hsl) => Math.min(Math.abs(a.h - b.h), 360 - Math.abs(a.h - b.h));

/** Nilai satu kombinasi; makin besar makin cocok. */
function comboScore(c: { outer: PickItem | null; top: PickItem | null; bottom: PickItem; shoes: PickItem | null }, ctx: PickContext, T: number) {
  const parts = [c.outer, c.top, c.bottom, c.shoes].filter(Boolean) as PickItem[];
  let s = parts.reduce((a, p) => a + itemScore(p, ctx), 0);
  // hangat badan atas: lapisan luar menambah, bukan sekadar rata-rata.
  // Jas hujan / luaran tahan air yang tipis = pelindung yang dilepas di tujuan → hampir tidak menambah gerah.
  const shell = ctx.season === "hujan" && !!c.outer && isShell(c.outer);
  const tw = c.top?.warmth ?? null, ow = c.outer?.warmth ?? null;
  const upper = shell ? (tw ?? 2) + 0.3 : tw != null && ow != null ? Math.max(tw, ow) + 0.6 : (ow ?? tw ?? T);
  s -= 1.3 * Math.abs(upper - T);
  if (c.bottom.warmth != null) s -= 0.9 * Math.abs(c.bottom.warmth - T);
  if (ctx.season === "hujan") s += shell ? 1.6 : c.outer?.waterproof ? 0.8 : c.top?.waterproof ? 0.6 : 0;
  if (c.outer && !c.top) s -= 0.4; // luaran tanpa dalaman terasa kurang lengkap
  // warna: dua warna mencolok yang berjauhan → bertabrakan; bawahan netral memudahkan padu-padan
  const col = ctx.colors;
  if (col) {
    const up = col[(c.outer ?? c.top)!.id], bot = col[c.bottom.id];
    if (up && bot && loud(up) && loud(bot) && hueGap(up, bot) > 25) s -= 1.4;
    if (bot && !loud(bot)) s += 0.3;
    if (up && loud(up) && ctx.event !== "santai") s -= 0.4; // warna mencolok kurang pas untuk kampus/formal
  }
  return s;
}

const top = <T extends PickItem>(list: T[], ctx: PickContext, n: number) =>
  list.map((it) => ({ it, s: itemScore(it, ctx) })).sort((a, b) => b.s - a.s || a.it.id.localeCompare(b.it.id)).slice(0, n).map((x) => x.it);

/** Alasan singkat yang bisa dibaca user. */
function explain<T extends PickItem>(c: { outer: T | null; top: T | null; bottom: T; shoes: T | null }, ctx: PickContext, T: number) {
  const notes: string[] = [];
  const hot = T < 2.6, cold = T > 3.6;
  const where = ctx.temp != null ? `${Math.round(ctx.temp)}°C` : `cuaca ${ctx.season}`;
  if (ctx.season === "hujan") {
    if (c.outer?.waterproof) notes.push(`${c.outer.name} menahan air di jalan${hot ? ", lepas begitu sampai supaya tidak gerah" : ""}.`);
    else notes.push(hot ? `${where.charAt(0).toUpperCase()}${where.slice(1)} masih gerah, jadi tanpa jaket tebal; bawa payung saja.` : "Bawa payung; belum ada luaran tahan air yang pas.");
  } else if (c.outer) notes.push(`${c.outer.name} menahan udara ${cold ? "dingin" : "sejuk"}.`);
  const inner = c.top;
  if (inner) notes.push(c.outer ? `${inner.name} di dalam.` : hot ? `${inner.name} cukup adem untuk ${where}.` : `${inner.name} pas untuk ${where}.`);
  if (ctx.season === "hujan" && c.bottom.material === "linen") notes.push(`${c.bottom.name} cepat kering kalau kena cipratan.`);
  if (c.shoes && ctx.season === "hujan" && !c.shoes.waterproof) notes.push(`${c.shoes.name} bisa basah; kalau ada sepatu tahan air, lebih aman.`);
  const off = [c.outer, c.top, c.bottom, c.shoes].filter((p): p is T => !!p && !p.formality.includes(ctx.event));
  if (off.length) notes.push(`Belum ada pilihan ${ctx.event} untuk ${off.map((p) => p.name.toLowerCase()).join(", ")}, jadi dipilih yang paling mendekati.`);
  return notes;
}

/**
 * Susun outfit dari lemari. Semua kombinasi (kandidat terbaik per bagian) dinilai utuh;
 * `variant` = peringkat ke-n dari kombinasi yang atasan/bawahannya berbeda. Null kalau belum ada atasan & bawahan.
 */
export function pickOutfit<T extends PickItem>(items: T[], ctx: PickContext, variant = 0): PickedOutfit<T> | null {
  const T = targetWarmth(ctx.season, ctx.temp);
  const of = (c: Category) => top(items.filter((i) => i.category === c), ctx, 6);
  const tops: (T | null)[] = of("atasan");
  const bottoms = of("bawahan");
  const shoes: (T | null)[] = of("alas-kaki");
  const outers: (T | null)[] = [null, ...of("luaran").slice(0, 4)];
  if (!bottoms.length || !(tops.length || outers.length > 1)) return null;
  if (!tops.length) tops.push(null);
  if (!shoes.length) shoes.push(null);

  const combos: { c: { outer: T | null; top: T | null; bottom: T; shoes: T | null }; s: number }[] = [];
  for (const o of outers)
    for (const t of tops) {
      if (!o && !t) continue;
      for (const b of bottoms)
        for (const sh of shoes) {
          const c = { outer: o, top: t, bottom: b, shoes: sh };
          combos.push({ c, s: comboScore(c, ctx, T) });
        }
    }
  combos.sort((a, b) => b.s - a.s);
  // variasi: lewati kombinasi yang bagian terlihatnya (atas + bawah) sama dengan yang sudah dipilih
  const seen = new Set<string>();
  const ranked = combos.filter(({ c }) => {
    const k = `${(c.outer ?? c.top)!.id}|${c.bottom.id}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 8);
  const best = ranked[variant % ranked.length].c;
  return { ...best, variants: ranked.length, notes: explain(best, ctx, T) };
}

// ---------- Atur outfit sendiri ----------
export type Slot = "outer" | "top" | "bottom" | "shoes";
export type Combo<T extends PickItem> = { outer: T | null; top: T | null; bottom: T; shoes: T | null };
export const SLOT_CATEGORY: Record<Slot, Category> = { outer: "luaran", top: "atasan", bottom: "bawahan", shoes: "alas-kaki" };

/** Peringatan untuk outfit (dipakai juga saat user mengatur sendiri): terlalu panas/dingin, tidak pas acara, lama kering, warna bertabrakan. */
export function assessOutfit<T extends PickItem>(c: Combo<T>, ctx: PickContext): { notes: string[]; warnings: string[] } {
  const T = targetWarmth(ctx.season, ctx.temp);
  const where = ctx.temp != null ? `${Math.round(ctx.temp)}°C` : `cuaca ${ctx.season}`;
  const warnings: string[] = [];
  const shell = ctx.season === "hujan" && !!c.outer && isShell(c.outer);
  for (const p of [c.outer, c.top, c.bottom]) {
    if (!p || p.warmth == null || (shell && p === c.outer)) continue;
    if (p.warmth - T > 1.6) warnings.push(`${p.name} terlalu hangat untuk ${where}.`);
    else if (T - p.warmth > 1.8 && !(p === c.top && c.outer)) warnings.push(`${p.name} kurang hangat untuk ${where}.`);
  }
  for (const p of [c.outer, c.top, c.bottom, c.shoes]) if (p && !p.formality.includes(ctx.event)) warnings.push(`${p.name} kurang pas untuk acara ${ctx.event}.`);
  if (ctx.season === "hujan" && ABSORBENT.has(c.bottom.material)) warnings.push(`${c.bottom.name} lama kering kalau kena hujan.`);
  if (ctx.season !== "hujan" && c.shoes?.type === "sepatu-bot") warnings.push(`${c.shoes.name} terasa berat kalau tidak hujan.`);
  const up = c.outer ?? c.top;
  const cu = up && ctx.colors?.[up.id], cb = ctx.colors?.[c.bottom.id];
  if (up && cu && cb && loud(cu) && loud(cb) && hueGap(cu, cb) > 25) warnings.push(`Warna ${up.name.toLowerCase()} dan ${c.bottom.name.toLowerCase()} sama-sama mencolok.`);
  const notes = explain(c, ctx, T).filter((n) => !n.startsWith("Belum ada pilihan"));
  return { notes, warnings };
}

/** Pilihan untuk satu bagian, diurutkan dari yang paling cocok; `ok` = cocok dengan cuaca & acara. */
export function rankSlot<T extends PickItem>(items: T[], slot: Slot, ctx: PickContext) {
  const T = targetWarmth(ctx.season, ctx.temp);
  return items
    .filter((i) => i.category === SLOT_CATEGORY[slot])
    .map((it) => {
      const s = itemScore(it, ctx) - (it.warmth == null || (slot === "outer" && ctx.season === "hujan" && isShell(it)) ? 0 : Math.abs(it.warmth - T));
      return { item: it, s, ok: s > -1.6 };
    })
    .sort((a, b) => b.s - a.s);
}
