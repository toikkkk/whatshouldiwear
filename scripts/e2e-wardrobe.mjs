// E2E: daftar → sesi → upload R2 → simpan → list → lihat foto → hapus → bersihkan user uji.
import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";

const B = process.env.E2E_URL ?? "http://localhost:3456";
let cookie = "";
const ok = (c, m) => { if (!c) { console.error("GAGAL:", m); process.exitCode = 1; throw new Error(m); } console.log("ok  ", m); };
const req = async (path, init = {}) => {
  const r = await fetch(B + path, { ...init, redirect: "manual", headers: { Origin: B, ...(cookie && { Cookie: cookie }), ...init.headers } });
  const sc = r.headers.getSetCookie?.() ?? [];
  if (sc.length) cookie = sc.map((c) => c.split(";")[0]).join("; ");
  return r;
};
const json = (b) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });

const email = `e2e-${Date.now()}@test.localhost`;
const sql = neon(process.env.DATABASE_URL);
try {
  ok((await req("/api/items")).status === 401, "API tanpa login ditolak (401)");

  let r = await req("/api/auth/sign-up/email", json({ name: "Uji E2E", email, password: randomBytes(12).toString("hex") }));
  ok(r.ok && cookie, `daftar akun uji (${r.status})`);
  r = await req("/api/auth/get-session");
  ok((await r.json())?.user?.email === email, "sesi login terbaca");

  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  r = await req("/api/uploads", json({ contentType: "image/png", size: png.length }));
  const up = await r.json();
  ok(r.ok && up.url, `minta URL upload (${r.status})`);
  const put = await fetch(up.url, { method: "PUT", headers: { "Content-Type": "image/png" }, body: png });
  ok(put.ok, `unggah foto ke R2 (${put.status} ${put.ok ? "" : await put.text()})`);

  ok((await req("/api/uploads", json({ contentType: "image/gif", size: 10 }))).status === 400, "format foto salah ditolak");
  ok((await req("/api/items", json({ imageKey: "users/orang-lain/items/x.png", type: "kaos" }))).status === 400, "kunci foto milik orang lain ditolak");

  r = await req("/api/items", json({ imageKey: up.key, name: "", type: "kaos", material: "katun", thickness: "tipis", sleeve: "pendek", formality: ["santai"], waterproof: false }));
  const { id } = await r.json();
  ok(r.status === 201 && id, "simpan baju ke Neon");

  r = await req("/api/items");
  const { items } = await r.json();
  const it = items.find((x) => x.id === id);
  ok(it && it.name === "Kaos" && it.warmth === 2, `baju muncul di daftar (nama ${it?.name}, hangat ${it?.warmth})`);
  const img = await fetch(it.imageUrl);
  ok(img.ok && (await img.arrayBuffer()).byteLength === png.length, "foto bisa dibuka lewat link sementara");

  r = await req("/lemari");
  ok(r.status === 200 && (await r.text()).includes("Kaos"), "halaman /lemari menampilkan baju");

  ok((await req(`/api/items/${id}`, { method: "DELETE" })).ok, "hapus baju");
  ok((await (await req("/api/items")).json()).items.length === 0, "lemari kosong lagi");
  ok((await fetch(it.imageUrl)).status === 404, "foto ikut terhapus dari R2");
} finally {
  await sql`delete from "user" where email = ${email}`;
  const [{ n }] = await sql`select count(*)::int n from "user" where email = ${email}`;
  console.log(n === 0 ? "ok   akun uji dibersihkan" : "PERINGATAN: akun uji masih ada");
}
