// Self-check logika cuaca & kontras tema. Jalankan: node scripts/check-weather.ts
import assert from "node:assert/strict";
import { classify, THEMES } from "../src/lib/weather.ts";

assert.equal(classify(61, 30), "hujan"); // hujan menang atas suhu
assert.equal(classify(95, 18), "hujan");
assert.equal(classify(3, 19), "sejuk");
assert.equal(classify(0, 22.9), "sejuk");
assert.equal(classify(0, 23), "kemarau");
assert.equal(classify(3, 32), "kemarau");
assert.equal(classify(45, 26), "kemarau");

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
for (const [k, t] of Object.entries(THEMES)) {
  const ratio = 1.05 / (lum(t.bg) + 0.05);
  assert.ok(ratio >= 4.5, `${k}: kontras teks putih ${ratio.toFixed(2)} < 4.5`);
}
console.log("ok: klasifikasi cuaca & kontras tema");
