// Self-check skor hangat & validasi label baju. Jalankan: node scripts/check-wardrobe.ts
import assert from "node:assert/strict";
import { parseItem, warmthScore } from "../src/lib/wardrobe.ts";

assert.equal(warmthScore("kaos", "katun", "tipis"), 2); // bawaan
assert.equal(warmthScore("kemeja", "linen", "tipis"), 2); // linen lebih adem
assert.equal(warmthScore("hoodie", "fleece", "tebal"), 4); // bawaan fleece tidak dihitung dua kali
assert.equal(warmthScore("hoodie", "katun", "sedang"), 2); // tanpa fleece, lebih tipis
assert.equal(warmthScore("celana-panjang", "denim", "tebal"), 5);
assert.equal(warmthScore("celana-pendek", "linen", "tipis"), 1); // tidak turun di bawah 1
assert.equal(warmthScore("sepatu", "kanvas", null), null);

const ok = parseItem({ type: "kemeja", material: "linen", thickness: "tipis", sleeve: "pendek", formality: ["kampus", "kampus", "x"], waterproof: false, name: "  Kemeja biru " });
assert.ok(ok.ok && ok.item.name === "Kemeja biru" && ok.item.formality.length === 1);
const noName = parseItem({ type: "rok", material: "katun", thickness: "tipis", formality: ["kampus"] });
assert.ok(noName.ok && noName.item.name === "Rok" && noName.item.sleeve === null);
assert.ok(!parseItem({ type: "gaun", material: "katun", formality: ["santai"] }).ok);
assert.ok(!parseItem({ type: "kaos", material: "emas", formality: ["santai"] }).ok);
assert.ok(!parseItem({ type: "kaos", material: "katun", thickness: "tipis", sleeve: "pendek", formality: [] }).ok);
console.log("ok: skor hangat & validasi label baju");

// saran outfit dari lemari
import { pickOutfit, targetWarmth } from "../src/lib/wardrobe.ts";
const it = (id: string, type: string, category: string, material: string, warmth: number | null, formality: string[], waterproof = false) => ({ id, name: id, type, category, material, warmth, formality, waterproof });
const lemari = [
  it("kaos", "kaos", "atasan", "katun", 2, ["santai", "kampus"]),
  it("hoodie", "hoodie", "atasan", "fleece", 4, ["santai"]),
  it("kemeja", "kemeja", "atasan", "katun", 3, ["kampus", "formal"]),
  it("pendek", "celana-pendek", "bawahan", "katun", 1, ["santai"]),
  it("jogger", "celana-panjang", "bawahan", "fleece", 4, ["santai"]),
  it("kulot", "celana-panjang", "bawahan", "linen", 1, ["santai", "kampus"]),
  it("rok", "rok", "bawahan", "katun", 3, ["kampus", "formal"]),
  it("jas-hujan", "jas-hujan", "luaran", "pvc", 3, ["santai"], true),
  it("jaket-merah", "jaket", "luaran", "nylon", 4, ["santai", "kampus"], true),
  it("blazer", "blazer", "luaran", "wol", 3, ["formal"]),
  it("sneakers", "sepatu", "alas-kaki", "kanvas", null, ["santai", "kampus"]),
  it("bot", "sepatu-bot", "alas-kaki", "karet", null, ["santai"], true),
];
assert.ok(Math.abs(targetWarmth("hujan", 27) - 2.14) < 0.01 && targetWarmth("sejuk", 10) === 5);
const panas = pickOutfit(lemari, { season: "kemarau", event: "santai", temp: 33 })!;
assert.equal(panas.top?.id, "kaos"); assert.equal(panas.outer, null); assert.notEqual(panas.bottom.id, "jogger"); assert.equal(panas.shoes?.id, "sneakers");
const sejuk = pickOutfit(lemari, { season: "sejuk", event: "santai", temp: 17 })!;
assert.ok(sejuk.top?.id === "hoodie" || sejuk.outer !== null); assert.equal(sejuk.bottom.id, "jogger");
// gerimis 27°C ke kampus: tanpa jaket tebal, pakai kemeja (kasus yang dikeluhkan user)
const kampus = pickOutfit(lemari, { season: "hujan", event: "kampus", temp: 27 })!;
assert.equal(kampus.outer, null); assert.equal(kampus.top?.id, "kemeja"); assert.equal(kampus.bottom.id, "kulot");
// hujan santai: jas hujan tahan air + sepatu bot, bawahan tidak menyerap air
const hujan = pickOutfit(lemari, { season: "hujan", event: "santai", temp: 27 })!;
assert.equal(hujan.outer?.id, "jas-hujan"); assert.equal(hujan.shoes?.id, "bot"); assert.notEqual(hujan.bottom.id, "jogger");
const resmi = pickOutfit(lemari, { season: "kemarau", event: "formal", temp: 30 })!;
assert.equal(resmi.top?.id, "kemeja"); assert.equal(resmi.bottom.id, "rok");
// warna: atasan merah + bawahan kuning bertabrakan → pilih bawahan netral
const warna = pickOutfit(
  [it("merah", "kaos", "atasan", "katun", 2, ["santai"]), it("kuning", "celana-pendek", "bawahan", "katun", 1, ["santai"]), it("abu", "celana-pendek", "bawahan", "katun", 1, ["santai"])],
  { season: "kemarau", event: "santai", temp: 32, colors: { merah: { h: 5, s: 0.7, l: 0.5 }, kuning: { h: 55, s: 0.8, l: 0.55 }, abu: { h: 0, s: 0.05, l: 0.5 } } },
)!;
assert.equal(warna.bottom.id, "abu");
assert.notEqual(pickOutfit(lemari, { season: "kemarau", event: "santai", temp: 33 }, 1)!.bottom.id + pickOutfit(lemari, { season: "kemarau", event: "santai", temp: 33 }, 1)!.top?.id, "pendekkaos");
assert.ok(kampus.notes.length > 0);
assert.equal(pickOutfit(lemari.filter((x) => x.category !== "bawahan"), { season: "sejuk", event: "santai" }), null);
console.log("ok: saran outfit dari lemari");

// atur sendiri: hoodie fleece saat 27°C diberi peringatan; pilihan terbaik untuk atasan kampus = kemeja
import { assessOutfit, rankSlot } from "../src/lib/wardrobe.ts";
const ctx27 = { season: "hujan" as const, event: "kampus" as const, temp: 27 };
const by = (id: string) => lemari.find((x) => x.id === id)!;
const w = assessOutfit({ outer: null, top: by("hoodie"), bottom: by("jogger"), shoes: by("sneakers") }, ctx27).warnings.join(" ");
assert.ok(/hoodie terlalu hangat/.test(w) && /kurang pas untuk acara kampus/.test(w) && /lama kering/.test(w));
assert.equal(assessOutfit({ outer: null, top: by("kemeja"), bottom: by("kulot"), shoes: by("sneakers") }, ctx27).warnings.length, 0);
assert.equal(rankSlot(lemari, "top", ctx27)[0].item.id, "kemeja");
assert.ok(!rankSlot(lemari, "top", ctx27).find((r) => r.item.id === "hoodie")!.ok);
console.log("ok: atur outfit sendiri");
