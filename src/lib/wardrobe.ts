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
export type Season = "kemarau" | "hujan" | "sejuk";

export type PickItem = { id: string; name: string; type: string; category: string; warmth: number | null; waterproof: boolean; formality: string[] };
export type PickedOutfit<T extends PickItem> = { outer: T | null; top: T | null; bottom: T; shoes: T | null; variants: number };

const TARGET_WARMTH: Record<Season, number> = { kemarau: 1.5, hujan: 3, sejuk: 4.2 };

/** Skor kecocokan satu baju (makin besar makin cocok); acara yang tidak cocok tetap boleh tapi dihukum berat. */
function fit(it: PickItem, season: Season, event: Formality) {
  let s = it.formality.includes(event) ? 0 : -6;
  if (it.warmth !== null) s -= Math.abs(it.warmth - TARGET_WARMTH[season]);
  if (season === "hujan" && it.waterproof) s += 3;
  if (season === "kemarau" && it.type === "hoodie") s -= 2;
  if (season !== "hujan" && it.type === "sepatu-bot") s -= 2; // bot karet hanya masuk akal saat hujan
  return s;
}

const rank = <T extends PickItem>(list: T[], season: Season, event: Formality) =>
  list.map((it) => ({ it, s: fit(it, season, event) })).sort((a, b) => b.s - a.s || a.it.id.localeCompare(b.it.id)).map((x) => x.it);

/**
 * Susun outfit dari lemari: atasan/luaran + bawahan (+ alas kaki). `variant` memutar kombinasi terbaik berikutnya.
 * Mengembalikan null kalau lemari belum punya bagian atas dan bawahan.
 */
export function pickOutfit<T extends PickItem>(items: T[], season: Season, event: Formality, variant = 0): PickedOutfit<T> | null {
  const by = (c: Category) => rank(items.filter((i) => i.category === c), season, event).slice(0, 4);
  const tops = by("atasan");
  const bottoms = by("bawahan");
  const shoes = by("alas-kaki");
  // luaran: wajib dipertimbangkan saat hujan/sejuk; saat kemarau hanya blazer untuk acara formal
  const outers = by("luaran").filter((o) => season !== "kemarau" || (event === "formal" && o.type === "blazer"));
  if (!bottoms.length || !(tops.length || outers.length)) return null;

  const variants = Math.max(tops.length, bottoms.length, outers.length, 1);
  const at = <X>(list: X[], k: number) => (list.length ? list[k % list.length] : null);
  const outer = season === "kemarau" && event !== "formal" ? null : at(outers, variant);
  return { outer, top: at(tops, variant), bottom: at(bottoms, variant)!, shoes: at(shoes, variant), variants };
}
