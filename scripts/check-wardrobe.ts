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
import { pickOutfit } from "../src/lib/wardrobe.ts";
const it = (id: string, type: string, category: string, warmth: number | null, formality: string[], waterproof = false) => ({ id, name: id, type, category, warmth, formality, waterproof });
const lemari = [
  it("kaos", "kaos", "atasan", 2, ["santai"]),
  it("hoodie", "hoodie", "atasan", 4, ["santai"]),
  it("kemeja", "kemeja", "atasan", 3, ["kampus", "formal"]),
  it("pendek", "celana-pendek", "bawahan", 1, ["santai"]),
  it("jogger", "celana-panjang", "bawahan", 4, ["santai"]),
  it("rok", "rok", "bawahan", 2, ["kampus", "formal"]),
  it("jas-hujan", "jas-hujan", "luaran", 3, ["santai"], true),
  it("blazer", "blazer", "luaran", 3, ["formal"]),
  it("sneakers", "sepatu", "alas-kaki", null, ["santai", "kampus"]),
  it("bot", "sepatu-bot", "alas-kaki", null, ["santai"], true),
];
const panas = pickOutfit(lemari, "kemarau", "santai")!;
assert.equal(panas.top?.id, "kaos"); assert.equal(panas.bottom.id, "pendek"); assert.equal(panas.outer, null); assert.equal(panas.shoes?.id, "sneakers");
const sejuk = pickOutfit(lemari, "sejuk", "santai")!;
assert.equal(sejuk.top?.id, "hoodie"); assert.equal(sejuk.bottom.id, "jogger");
const hujan = pickOutfit(lemari, "hujan", "santai")!;
assert.equal(hujan.outer?.id, "jas-hujan"); assert.equal(hujan.shoes?.id, "bot");
const resmi = pickOutfit(lemari, "kemarau", "formal")!;
assert.equal(resmi.top?.id, "kemeja"); assert.equal(resmi.bottom.id, "rok"); assert.equal(resmi.outer?.id, "blazer");
assert.notEqual(pickOutfit(lemari, "kemarau", "santai", 1)!.top?.id, "kaos"); // varian berikutnya berbeda
assert.equal(pickOutfit(lemari.filter((x) => x.category !== "bawahan"), "sejuk", "santai"), null);
console.log("ok: saran outfit dari lemari");
