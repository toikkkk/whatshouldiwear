"use client";
// Halaman Lemari: grid ItemTile + filter kategori + hapus. Komponen mengikuti design system (ItemTile, EmptyState).
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { ItemView } from "@/lib/items";
import { CATEGORIES, CATEGORY_LABEL, MATERIAL_LABEL, type Category, type Material } from "@/lib/wardrobe";

const FILTERS: ("semua" | Category)[] = ["semua", ...CATEGORIES];

function Warmth({ value }: { value: number }) {
  return (
    <span className="absolute top-2 right-2 inline-flex gap-0.5 rounded-full bg-white px-1.5 py-1" aria-label={`Skor hangat ${value} dari 5`} role="img">
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} className={`h-2.5 w-1.5 rounded-[2px] ${i < value ? "bg-[#b4501a]" : "bg-ink/15"}`} />
      ))}
    </span>
  );
}

export default function Wardrobe({ initial }: { initial: ItemView[] }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("semua");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState("");
  const shown = filter === "semua" ? items : items.filter((i) => i.category === filter);

  const remove = async (id: string) => {
    setError("");
    const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Baju belum bisa dihapus. Coba lagi.");
      return;
    }
    setItems((list) => list.filter((i) => i.id !== id));
    setConfirming(null);
  };

  return (
    <section className="mx-auto max-w-6xl px-5 pt-10 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-ink/55">Lemari</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-[-0.03em] md:text-5xl">Lemarimu</h1>
          <p className="mt-1 text-sm text-ink/60">{items.length ? `${items.length} baju tersimpan` : "Belum ada baju"}</p>
        </div>
        <Link href="/lemari/tambah" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5">
          + Tambah baju
        </Link>
      </div>

      {items.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors ${filter === f ? "border-ink bg-ink text-white" : "border-ink/15 bg-white hover:border-ink/40"}`}
            >
              {f === "semua" ? "Semua" : CATEGORY_LABEL[f]}
            </button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}

      {items.length === 0 ? (
        <div className="mt-10 grid justify-items-center gap-3 rounded-3xl border border-ink/8 bg-white px-7 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-[#f2efea]" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 7a2 2 0 1 1 2-2" /><path d="M12 7v1.5L3 15.5a1 1 0 0 0 .6 1.8h16.8a1 1 0 0 0 .6-1.8L12 8.5" /></svg>
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight">Lemarimu masih kosong</h2>
          <p className="max-w-[34ch] text-[15px] text-ink/60">Tambah beberapa baju supaya saran outfit memakai yang kamu punya.</p>
          <Link href="/lemari/tambah" className="mt-2 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white">Tambah baju pertamamu</Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-10 text-sm text-ink/60">Belum ada {CATEGORY_LABEL[filter as Category].toLowerCase()} di lemarimu.</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {shown.map((it) => (
            <li key={it.id} className="group flex flex-col overflow-hidden rounded-2xl border border-ink/8 bg-white">
              <div className="relative aspect-[4/5] bg-[#f2efea]">
                <Image src={it.imageUrl} alt={it.name} fill unoptimized sizes="(min-width: 1024px) 20vw, 50vw" className="object-contain p-3" />
                {it.warmth !== null && <Warmth value={it.warmth} />}
              </div>
              <div className="flex items-start justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{it.name}</p>
                  <p className="truncate text-xs text-ink/60">
                    {CATEGORY_LABEL[it.category as Category]} · {MATERIAL_LABEL[it.material as Material] ?? it.material}
                    {it.waterproof ? " · tahan air" : ""}
                  </p>
                </div>
                {confirming === it.id ? (
                  <span className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => remove(it.id)} className="rounded-full bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white">Hapus</button>
                    <button type="button" onClick={() => setConfirming(null)} className="rounded-full px-2 py-1 text-[11px] text-ink/60">Batal</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirming(it.id)} aria-label={`Hapus ${it.name}`} className="shrink-0 rounded-full px-2 py-1 text-xs text-ink/40 hover:text-red-700">
                    Hapus
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
