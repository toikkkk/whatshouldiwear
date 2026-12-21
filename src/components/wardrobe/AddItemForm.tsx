"use client";
// Tambah baju: foto (dikompres di browser) + label. Memilih jenis mengisi label lain otomatis;
// label yang belum disentuh user bertanda "otomatis". Simpan = minta URL upload → kirim foto ke R2 → simpan data.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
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

function Opt({ on, auto, children, onClick }: { on: boolean; auto?: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${on ? "border-ink bg-ink text-white" : "border-ink/15 bg-white hover:border-ink/40"}`}
    >
      {children}
      {on && auto && <span className="ml-1.5 text-[10px] opacity-70">otomatis</span>}
    </button>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-xs font-semibold text-ink/60">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

export default function AddItemForm() {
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

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);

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
    try {
      const blob = await compress(file);
      if (blob.size > 5 * 1024 * 1024) throw new Error("Foto masih lebih dari 5 MB setelah dikecilkan.");
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Foto tidak bisa diproses.");
    } finally {
      setStatus("idle");
    }
  };

  const save = async () => {
    setError("");
    if (!photo) return setError("Tambahkan foto bajunya dulu.");
    if (!type) return setError("Pilih jenis bajunya dulu.");
    if (!formality.length) return setError("Pilih minimal satu acara.");
    setStatus("saving");
    try {
      const up = await fetch("/api/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: photo.blob.type, size: photo.blob.size }),
      });
      const upData = await up.json();
      if (!up.ok) throw new Error(upData.error ?? "Gagal menyiapkan upload.");
      const put = await fetch(upData.url, { method: "PUT", headers: { "Content-Type": photo.blob.type }, body: photo.blob }).catch(() => null);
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

  return (
    <section className="mx-auto max-w-6xl px-5 pt-10 md:px-10">
      <Link href="/lemari" className="text-sm text-ink/60 hover:text-ink">← Lemari</Link>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-[-0.03em] md:text-5xl">Tambah baju</h1>

      <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-12">
        {/* foto */}
        <div>
          {photo ? (
            <div className="relative overflow-hidden rounded-2xl border border-ink/8 bg-[#f2efea]">
              {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal (blob URL) */}
              <img src={photo.url} alt="Pratinjau foto baju" className="aspect-[4/5] w-full object-contain p-4" />
              <label className="absolute right-3 bottom-3 cursor-pointer rounded-full bg-white px-4 py-2 text-xs font-semibold shadow">
                Ganti foto
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
            </div>
          ) : (
            <div className="grid min-h-[320px] place-items-center gap-2 rounded-2xl border-2 border-dashed border-ink/20 bg-[#f2efea] p-7 text-center text-[13px] text-ink/60">
              <svg viewBox="0 0 24 24" className="h-7 w-7 text-ink" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 8h3l2-2.5h6L17 8h3v11H4Z" /><circle cx="12" cy="13" r="3.5" /></svg>
              <span>
                <strong className="block text-[15px] font-semibold text-ink">{status === "photo" ? "Memproses foto…" : "Foto bajunya"}</strong>
                Taruh di lantai atau gantungan, cahaya terang, satu baju saja.
              </span>
              <span className="flex flex-wrap justify-center gap-2">
                <label className="inline-flex h-11 cursor-pointer items-center rounded-full bg-ink px-5 text-sm font-semibold text-white">
                  Ambil foto
                  <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
                </label>
                <label className="inline-flex h-11 cursor-pointer items-center rounded-full border border-ink/15 bg-white px-5 text-sm font-semibold">
                  Pilih dari galeri
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
                </label>
              </span>
            </div>
          )}
        </div>

        {/* label */}
        <div className="grid content-start gap-6">
          <Row label="Jenis">
            {TYPE_IDS.map((t) => (
              <Opt key={t} on={type === t} onClick={() => pickType(t)}>{TYPES[t].label}</Opt>
            ))}
          </Row>

          {d && (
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
              <Row label="Cocok untuk (boleh lebih dari satu)">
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
              <div>
                <label htmlFor="item-name" className="mb-2 block text-xs font-semibold text-ink/60">Nama (opsional)</label>
                <input
                  id="item-name"
                  value={name}
                  maxLength={60}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`mis. ${d.label} biru`}
                  className="h-11 w-full max-w-sm rounded-lg border border-ink/12 bg-white px-4 text-sm outline-none focus:border-wx"
                />
              </div>
              {warmth !== null && (
                <p className="text-sm text-ink/70">
                  Skor hangat: <strong>{warmth}/5</strong> — {warmth <= 2 ? "cocok untuk kemarau" : warmth >= 4 ? "cocok untuk udara sejuk" : "cocok untuk sebagian besar cuaca"}.
                </p>
              )}
            </>
          )}

          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div>
            <button
              type="button"
              onClick={save}
              disabled={status !== "idle"}
              className="inline-flex h-12 items-center rounded-full bg-ink px-7 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-60"
            >
              {status === "saving" ? "Menyimpan…" : "Simpan ke lemari"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
