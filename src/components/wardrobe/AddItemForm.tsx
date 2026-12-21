"use client";
// Tambah baju: foto (dikompres di browser) + label. Memilih jenis mengisi label lain otomatis;
// label yang belum disentuh user bertanda "otomatis". Simpan = minta URL upload → kirim foto ke R2 → simpan data.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AppHeader from "./AppHeader";
import { Hanger, Warmth } from "./Wardrobe";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  FORMALITY,
  MATERIALS,
  MATERIAL_LABEL,
  SLEEVES,
  THICKNESS,
  TYPES,
  TYPE_IDS,
  warmthScore,
  type Formality,
  type Material,
  type Sleeve,
  type Thickness,
  type TypeDefault,
  type TypeId,
} from "@/lib/wardrobe";

type Field = "material" | "thickness" | "sleeve" | "formality" | "waterproof";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Kecilkan foto ke sisi terpanjang 1200px dan WebP (JPEG bila browser tidak bisa WebP). */
async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const toBlob = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.82));
  const webp = await toBlob("image/webp");
  const blob = webp?.type === "image/webp" ? webp : await toBlob("image/jpeg");
  if (!blob) throw new Error("Foto tidak bisa diproses.");
  return blob;
}

/**
 * Bersihkan hasil pemotong: alpha rendah (bercak sisa latar) dibuang, tepi dipertegas,
 * lalu bercak kecil yang terpisah dari baju dihapus. Bagian ≥ 8% bagian terbesar tetap (mis. sepasang sepatu).
 */
function cleanAlpha(px: Uint8ClampedArray, w: number, h: number) {
  for (let i = 3; i < px.length; i += 4) px[i] = Math.round(255 * Math.min(1, Math.max(0, (px[i] - 110) / 110)));
  const k = 4; // grid kasar supaya pencarian komponen cepat
  const gw = Math.ceil(w / k), gh = Math.ceil(h / k);
  const on = new Uint8Array(gw * gh);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 0) on[((y / k) | 0) * gw + ((x / k) | 0)] = 1;
  const lab = new Int32Array(gw * gh);
  const sizes = [0];
  const stack: number[] = [];
  for (let i = 0; i < on.length; i++) {
    if (!on[i] || lab[i]) continue;
    const id = sizes.length;
    let n = 0;
    lab[i] = id;
    stack.push(i);
    while (stack.length) {
      const c = stack.pop()!;
      n++;
      const cx = c % gw, cy = (c / gw) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const j = ny * gw + nx;
        if (on[j] && !lab[j]) {
          lab[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = lab[((y / k) | 0) * gw + ((x / k) | 0)];
      if (l && sizes[l] < 0.08 * big) px[(y * w + x) * 4 + 3] = 0;
    }
}

/** Potong ke area baju (alpha) + margin tipis, simpan WebP ber-alpha (PNG bila browser tak bisa WebP). */
async function trimCutout(blob: Blob) {
  const bmp = await createImageBitmap(blob);
  const w = bmp.width, h = bmp.height;
  const src = document.createElement("canvas");
  src.width = w;
  src.height = h;
  const g = src.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  bmp.close();
  const img = g.getImageData(0, 0, w, h);
  cleanAlpha(img.data, w, h);
  g.putImageData(img, 0, 0);
  const a = img.data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (a[(y * w + x) * 4 + 3] > 24) {
        n++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  const coverage = n / (w * h);
  if (x1 < 0) return { blob, coverage };
  const pad = Math.round(0.03 * Math.max(x1 - x0, y1 - y0));
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1 + pad * 2;
  out.height = y1 - y0 + 1 + pad * 2;
  out.getContext("2d")!.drawImage(src, pad - x0, pad - y0);
  const toBlob = (type: string) => new Promise<Blob | null>((r) => out.toBlob(r, type, 0.86));
  const webp = await toBlob("image/webp");
  const res = webp?.type === "image/webp" ? webp : await toBlob("image/png");
  if (!res) throw new Error("Potongan foto tidak bisa disimpan.");
  return { blob: res, coverage };
}

const GUIDE_DO = [
  "Satu baju saja, dibentangkan rata di lantai/kasur atau digantung di pintu",
  "Latar polos yang kontras: baju terang di latar gelap, baju gelap di latar terang",
  "Seluruh baju masuk bingkai, sisakan ruang di sekelilingnya",
  "Cahaya terang dan rata (dekat jendela), kamera sejajar dari depan",
];
const GUIDE_AVOID = ["Baju sedang dipakai orang", "Latar bermotif atau berantakan", "Bayangan keras / lampu kilat", "Baju terlipat atau terpotong bingkai"];

function Guide() {
  return (
    <details className="group mt-5 rounded-2xl border border-ink/10 bg-white/70 p-4 open:bg-white" open>
      <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-semibold">
        Panduan memotret supaya latar terpotong rapi
        <span className="text-ink/40 transition-transform group-open:rotate-180" aria-hidden>⌄</span>
      </summary>
      <div className="mt-3 grid gap-4 text-[13px] sm:grid-cols-[1.4fr_1fr]">
        <ul className="grid gap-2">
          {GUIDE_DO.map((t) => (
            <li key={t} className="flex gap-2"><span className="mt-px font-bold text-[#3f7a3a]" aria-hidden>✓</span><span>{t}</span></li>
          ))}
        </ul>
        <div>
          <p className="mb-2 text-[12px] text-ink/50">Hindari</p>
          <ul className="grid gap-2 text-ink/70">
            {GUIDE_AVOID.map((t) => (
              <li key={t} className="flex gap-2"><span className="mt-px font-bold text-red-700" aria-hidden>✕</span><span>{t}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}

function Opt({ on, auto, children, onClick }: { on: boolean; auto?: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 items-center rounded-full border px-3.5 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${on ? "border-ink bg-ink font-semibold text-white" : "border-ink/12 bg-white text-ink/80 hover:border-ink/40"}`}
    >
      {children}
      {on && auto && <span className="ml-1.5 rounded-full bg-white/20 px-1.5 text-[10px] font-medium">otomatis</span>}
    </button>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[12px] text-ink/50">{label}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  );
}

/** Satu langkah bernomor; `done` memberi centang. */
function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <section className="border-t border-ink/10 py-6 first:border-t-0 first:pt-0">
      <h2 className="mb-4 flex items-center gap-3 text-[15px] font-semibold">
        <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${done ? "bg-[#b4501a] text-white" : "border border-ink/20 text-ink/60"}`} aria-hidden>
          {done ? "✓" : n}
        </span>
        {title}
      </h2>
      <div className="grid gap-5 pl-9">{children}</div>
    </section>
  );
}

export default function AddItemForm({ userName }: { userName: string }) {
  const router = useRouter();
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [type, setType] = useState<TypeId | null>(null);
  const [material, setMaterial] = useState<Material>("katun");
  const [thickness, setThickness] = useState<Thickness | null>(null);
  const [sleeve, setSleeve] = useState<Sleeve | null>(null);
  const [formality, setFormality] = useState<Formality[]>([]);
  const [waterproof, setWaterproof] = useState(false);
  const [name, setName] = useState("");
  const [touched, setTouched] = useState<Set<Field>>(new Set());
  const [status, setStatus] = useState<"idle" | "photo" | "saving">("idle");
  const [error, setError] = useState("");
  // potong latar otomatis (di browser): hasilnya dipakai bila berhasil, foto asli tetap bisa dipilih
  const [cut, setCut] = useState<{ blob: Blob; url: string } | null>(null);
  const [useCut, setUseCut] = useState(true);
  const [cutState, setCutState] = useState<"idle" | "cutting" | "done" | "failed">("idle");
  const [cutNote, setCutNote] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const cutRun = useRef(0);

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);
  useEffect(() => () => {
    if (cut) URL.revokeObjectURL(cut.url);
  }, [cut]);
  const chosen = useCut && cut ? cut : photo;

  const d: TypeDefault | null = type ? TYPES[type] : null;
  const touch = (f: Field) => setTouched((t) => new Set(t).add(f));
  const auto = (f: Field) => !touched.has(f);

  const pickType = (t: TypeId) => {
    const def: TypeDefault = TYPES[t];
    setType(t);
    // isi otomatis hanya label yang belum diubah user
    if (auto("material")) setMaterial(def.material);
    if (auto("thickness") || def.thickness === null) setThickness(def.thickness);
    if (auto("sleeve") || def.sleeve === null) setSleeve(def.sleeve);
    if (auto("formality")) setFormality(def.formality);
    if (auto("waterproof")) setWaterproof(def.waterproof);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) return setError("Pilih file gambar, ya.");
    setStatus("photo");
    let blob: Blob;
    try {
      blob = await compress(file);
      if (blob.size > 5 * 1024 * 1024) throw new Error("Foto masih lebih dari 5 MB setelah dikecilkan.");
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      setCut(null);
      setUseCut(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Foto tidak bisa diproses.");
      setStatus("idle");
      return;
    }
    setStatus("idle");
    cutBackground(blob);
  };

  // berjalan di latar belakang; user tetap bisa mengisi label selama proses
  const cutBackground = async (blob: Blob) => {
    const run = ++cutRun.current;
    setCutState("cutting");
    setCutNote("");
    setProgress(null);
    try {
      const { removeBackground } = await import("@imgly/background-removal");
      const out = await removeBackground(blob, {
        model: "isnet_quint8",
        output: { format: "image/png" },
        progress: (key, cur, total) => {
          if (run === cutRun.current && key.startsWith("fetch") && total) setProgress(cur / total);
        },
      });
      const res = await trimCutout(out);
      if (run !== cutRun.current) return;
      if (res.coverage < 0.02) {
        setCutState("failed");
        setCutNote("Bajunya belum terdeteksi jelas. Foto asli dipakai; coba foto ulang di latar polos yang kontras.");
        return;
      }
      if (res.blob.size > 5 * 1024 * 1024) throw new Error("terlalu besar");
      setCut({ blob: res.blob, url: URL.createObjectURL(res.blob) });
      setCutState("done");
    } catch {
      if (run !== cutRun.current) return;
      setCutState("failed");
      setCutNote("Latar belum bisa dipotong di perangkat ini. Foto asli tetap bisa disimpan.");
    }
  };

  const save = async () => {
    setError("");
    if (!photo || !chosen) return setError("Tambahkan foto bajunya dulu.");
    if (cutState === "cutting") return setError("Tunggu sebentar, latar foto sedang dipotong.");
    if (!type) return setError("Pilih jenis bajunya dulu.");
    if (!formality.length) return setError("Pilih minimal satu acara.");
    setStatus("saving");
    try {
      const up = await fetch("/api/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: chosen.blob.type, size: chosen.blob.size }),
      });
      const upData = await up.json();
      if (!up.ok) throw new Error(upData.error ?? "Gagal menyiapkan upload.");
      const put = await fetch(upData.url, { method: "PUT", headers: { "Content-Type": chosen.blob.type }, body: chosen.blob }).catch(() => null);
      if (!put?.ok) throw new Error("Foto gagal terunggah ke penyimpanan. Coba lagi.");
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageKey: upData.key, name, type, material, thickness, sleeve, formality, waterproof }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan baju.");
      router.push("/lemari");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
      setStatus("idle");
    }
  };

  const warmth = type ? warmthScore(type, material, thickness) : null;
  const pickInput = (camera: boolean) => (
    <input type="file" accept="image/*" {...(camera && { capture: "environment" as const })} className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
  );

  return (
    <section className="mx-auto max-w-[1600px] px-3 pt-3 md:px-6 md:pt-6">
      {/* banner ringkas, satu keluarga dengan rel di halaman Lemari */}
      <div className="relative overflow-hidden rounded-[28px] bg-[#c49d86] px-5 pt-5 pb-7 md:px-9 md:pt-7 md:pb-9">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(255,255,255,0.22),transparent_60%)]" />
        <div className="relative">
          <AppHeader name={userName} light />
          <nav className="mt-8 text-[13px] text-white/75 md:mt-10" aria-label="Breadcrumb">
            <Link href="/lemari" className="hover:text-white">Lemari</Link> <span aria-hidden>/</span> <span className="text-white">Tambah baju</span>
          </nav>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-[-0.02em] text-white md:text-4xl">Gantung baju baru</h1>
          <p className="mt-1 text-[14px] text-white/80">Foto, pilih jenisnya, sisanya kami isi otomatis.</p>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-[1400px] gap-8 px-2 md:mt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:gap-14">
        {/* foto: kotak katalog yang sama dengan grid Lemari */}
        <div className="md:sticky md:top-6 md:self-start">
          <div className="flex flex-col items-center">
            <Hanger />
            <div
              className={`relative aspect-square w-full overflow-hidden rounded-t-[36px] rounded-b-lg bg-[#f1efec] ${photo ? "" : "border-2 border-dashed border-ink/15"}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onFile(e.dataTransfer.files?.[0]);
              }}
            >
              {photo && chosen ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal (blob URL) */}
                  <img
                    src={chosen.url}
                    alt={chosen === cut ? "Pratinjau baju tanpa latar" : "Pratinjau foto baju"}
                    className={`h-full w-full object-contain p-6 transition-opacity ${cutState === "cutting" ? "opacity-50" : ""}`}
                    style={chosen === cut ? { filter: "drop-shadow(0 18px 18px rgba(60,35,20,0.28))" } : undefined}
                  />
                  {cutState === "cutting" && (
                    <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-2xl bg-white/90 p-4 text-center shadow" role="status">
                      <p className="text-[14px] font-semibold">Memotong latar…</p>
                      <p className="mt-1 text-[12px] text-ink/60">
                        {progress !== null && progress < 1 ? `Mengunduh pemotong ${Math.round(progress * 100)}% (sekali saja, ±40 MB)` : "Biasanya beberapa detik. Kamu bisa isi label dulu."}
                      </p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
                        <div className={`h-full rounded-full bg-[#b4501a] ${progress === null || progress >= 1 ? "w-1/3 animate-pulse" : ""}`} style={progress !== null && progress < 1 ? { width: `${Math.round(progress * 100)}%` } : undefined} />
                      </div>
                    </div>
                  )}
                  <label className="absolute right-3 bottom-3 cursor-pointer rounded-full bg-white/95 px-4 py-2 text-xs font-semibold shadow">
                    Ganti foto
                    {pickInput(false)}
                  </label>
                </>
              ) : (
                <div className="grid h-full place-content-center justify-items-center gap-4 p-6 text-center">
                  <svg viewBox="0 0 24 24" className="h-9 w-9 text-ink/70" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 8h3l2-2.5h6L17 8h3v11H4Z" /><circle cx="12" cy="13" r="3.5" /></svg>
                  <div>
                    <p className="text-[15px] font-semibold">{status === "photo" ? "Memproses foto…" : "Foto bajunya"}</p>
                    <p className="mt-1 max-w-[30ch] text-[13px] text-ink/55">Latarnya kami potong otomatis. Ikuti panduan di bawah supaya hasilnya rapi. Bisa juga seret foto ke sini.</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <label className="inline-flex h-11 cursor-pointer items-center rounded-full bg-ink px-5 text-sm font-semibold text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
                      Ambil foto
                      {pickInput(true)}
                    </label>
                    <label className="inline-flex h-11 cursor-pointer items-center rounded-full border border-ink/15 bg-white px-5 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
                      Pilih dari galeri
                      {pickInput(false)}
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* keterangan seperti di grid Lemari */}
          <div className="mt-3 min-h-[38px] px-1">
            <p className="truncate text-[13px] font-medium">
              {d ? name.trim() || d.label : <span className="text-ink/40">Belum ada jenis</span>}
              {d && <span className="font-normal text-ink/45"> ({MATERIAL_LABEL[material]}{waterproof ? ", tahan air" : ""})</span>}
            </p>
            {warmth !== null && <p className="mt-0.5 text-[12px] text-ink/60"><Warmth value={warmth} /></p>}
          </div>
          {cut && (
            <div className="mt-3 inline-flex rounded-full border border-ink/12 bg-white p-1 text-[13px]" role="group" aria-label="Foto yang disimpan">
              <button type="button" aria-pressed={useCut} onClick={() => setUseCut(true)} className={`rounded-full px-3.5 py-1.5 ${useCut ? "bg-ink font-semibold text-white" : "text-ink/70"}`}>Latar dipotong</button>
              <button type="button" aria-pressed={!useCut} onClick={() => setUseCut(false)} className={`rounded-full px-3.5 py-1.5 ${!useCut ? "bg-ink font-semibold text-white" : "text-ink/70"}`}>Foto asli</button>
            </div>
          )}
          {cutNote && <p className="mt-3 text-[13px] text-[#9a4a12]">{cutNote}</p>}
          <Guide />
        </div>

        {/* label */}
        <div>
          <Step n={1} title="Jenis baju" done={!!type}>
            {CATEGORIES.map((c) => (
              <Row key={c} label={CATEGORY_LABEL[c]}>
                {TYPE_IDS.filter((t) => TYPES[t].category === c).map((t) => (
                  <Opt key={t} on={type === t} onClick={() => pickType(t)}>{TYPES[t].label}</Opt>
                ))}
              </Row>
            ))}
          </Step>

          <Step n={2} title="Detail" done={!!d}>
            {d ? (
              <>
                <Row label="Bahan">
                  {MATERIALS.map((m) => (
                    <Opt key={m} on={material === m} auto={auto("material")} onClick={() => { setMaterial(m); touch("material"); }}>{MATERIAL_LABEL[m]}</Opt>
                  ))}
                </Row>
                {d.thickness !== null && (
                  <Row label="Ketebalan">
                    {THICKNESS.map((t) => (
                      <Opt key={t} on={thickness === t} auto={auto("thickness")} onClick={() => { setThickness(t); touch("thickness"); }}>{cap(t)}</Opt>
                    ))}
                  </Row>
                )}
                {d.sleeve !== null && (
                  <Row label="Lengan">
                    {SLEEVES.map((s) => (
                      <Opt key={s} on={sleeve === s} auto={auto("sleeve")} onClick={() => { setSleeve(s); touch("sleeve"); }}>{cap(s)}</Opt>
                    ))}
                  </Row>
                )}
              </>
            ) : (
              <p className="text-[13px] text-ink/50">Pilih jenis dulu. Bahan, ketebalan, dan lengan akan terisi otomatis, tinggal kamu koreksi.</p>
            )}
          </Step>

          <Step n={3} title="Cocok untuk" done={!!d && formality.length > 0}>
            {d ? (
              <Row label="Boleh lebih dari satu">
                {FORMALITY.map((f) => (
                  <Opt
                    key={f}
                    on={formality.includes(f)}
                    auto={auto("formality")}
                    onClick={() => { setFormality((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f])); touch("formality"); }}
                  >
                    {cap(f)}
                  </Opt>
                ))}
                <Opt on={waterproof} auto={auto("waterproof")} onClick={() => { setWaterproof((w) => !w); touch("waterproof"); }}>Tahan air</Opt>
              </Row>
            ) : (
              <p className="text-[13px] text-ink/50">Santai, kampus, atau formal.</p>
            )}
          </Step>

          <Step n={4} title="Nama" done={!!name.trim()}>
            <div>
              <label htmlFor="item-name" className="sr-only">Nama baju (opsional)</label>
              <input
                id="item-name"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                placeholder={d ? `Opsional, mis. ${d.label} biru` : "Opsional"}
                className="h-11 w-full max-w-sm rounded-full border border-ink/12 bg-white px-5 text-sm outline-none focus:border-ink/50"
              />
            </div>
          </Step>

          <div className="sticky bottom-[84px] z-10 md:bottom-3 mt-2 flex items-center justify-between gap-4 rounded-full border border-ink/10 bg-white/95 py-2 pr-2 pl-5 shadow-[0_10px_30px_-12px_rgba(40,25,15,0.35)] backdrop-blur">
            <p className="min-w-0 truncate text-[13px] text-ink/65" role={error ? "alert" : undefined}>
              {error ? (
                <span className="text-red-700">{error}</span>
              ) : warmth !== null ? (
                warmth <= 2 ? "Cocok untuk kemarau" : warmth >= 4 ? "Cocok untuk udara sejuk" : "Cocok untuk sebagian besar cuaca"
              ) : (
                cutState === "cutting" ? "Memotong latar foto…" : `${[photo, type].filter(Boolean).length}/2 langkah wajib`
              )}
            </p>
            <button
              type="button"
              onClick={save}
              disabled={status !== "idle" || cutState === "cutting"}
              className="inline-flex h-11 shrink-0 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-60"
            >
              {status === "saving" ? "Menyimpan…" : "Simpan ke lemari"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
