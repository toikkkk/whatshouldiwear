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
