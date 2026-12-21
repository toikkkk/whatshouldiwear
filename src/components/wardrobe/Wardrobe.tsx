"use client";
// Halaman Lemari: rel 3D (baju menyamping, yang aktif berputar menghadap depan) + tab kategori + grid katalog
// + tampilan detail semi-3D (miring mengikuti pointer).
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ItemView } from "@/lib/items";
import { CATEGORIES, CATEGORY_LABEL, MATERIAL_LABEL, type Category, type Material } from "@/lib/wardrobe";
import AppHeader from "./AppHeader";

const FILTERS: ("semua" | Category)[] = ["semua", ...CATEGORIES];
const EASE = "cubic-bezier(.2,.8,.2,1)";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const material = (m: string) => MATERIAL_LABEL[m as Material] ?? m;

export function Hanger({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 24" className={`relative z-10 -mb-1 h-6 w-12 text-[#3b2a20] ${className}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M24 10V7.5a3.2 3.2 0 1 0-3.2-3.2" />
      <path d="M24 10 3 22h42Z" />
    </svg>
  );
}

export function Warmth({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Skor hangat ${value} dari 5`} role="img">
      <span className="inline-flex gap-[2px]" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className={`h-2 w-[5px] rounded-[1.5px] ${i < value ? "bg-[#b4501a]" : "bg-ink/15"}`} />
        ))}
      </span>
      <span aria-hidden>Hangat {value}/5</span>
    </span>
  );
}

/** Banner: rel kayu. Baju menyamping (rotateY), yang aktif berputar menghadap depan. */
function Rail({ items, name, onOpen }: { items: ItemView[]; name: string; onOpen: (id: string) => void }) {
  const [active, setActive] = useState(() => Math.floor((items.length - 1) / 2));
  const [peek, setPeek] = useState<number | null>(null); // hover: berputar setengah, tanpa mengubah tata letak
  const listRef = useRef<HTMLUListElement>(null);
  const a = Math.min(active, Math.max(0, items.length - 1));
  const cur = items[a];

  // tengahkan baju aktif (hanya menggulir rel). Hover tidak menggeser rel, supaya baju di bawah kursor tidak berganti sendiri.
  const center = useRef<"instant" | "smooth" | null>("instant");
  useEffect(() => {
    const how = center.current;
    const ul = listRef.current;
    if (!how || !ul) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // padding rel = setengah layar − setengah baju aktif, jadi posisi tengah = jumlah baju di kiri × lebar baju menyamping
    const narrow = matchMedia("(min-width: 768px)").matches ? 80 : 56;
    // flag dikosongkan di dalam timeout: StrictMode menjalankan efek dua kali dan membatalkan timeout pertama
    const t = setTimeout(() => {
      center.current = null;
      ul.scrollTo({ left: a * narrow, behavior: how === "smooth" && !reduce ? "smooth" : "auto" });
    });
    return () => clearTimeout(t);
  }, [a, items.length]);

  const go = (i: number) => {
    center.current = "smooth";
    setActive(Math.min(items.length - 1, Math.max(0, i)));
  };
  const step = (d: number) => go(a + d);

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[#c49d86] px-5 pt-5 pb-6 md:px-12 md:pt-8 md:pb-9">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(255,255,255,0.22),transparent_60%)]" />
      <div className="relative">
        <AppHeader name={name} light />
      </div>

      <div className="relative -mx-5 mt-6 md:-mx-12 md:mt-10">
        <div aria-hidden className="absolute inset-x-0 top-[3px] h-[7px] bg-gradient-to-b from-[#e7d3bf] to-[#a8836b] shadow-[0_3px_6px_rgba(60,35,20,0.35)]" />
        {items.length ? (
          <ul
            ref={listRef}
            className="relative flex overflow-x-auto px-[calc(50%-110px)] [scrollbar-width:none] md:px-[calc(50%-160px)] [&::-webkit-scrollbar]:hidden"
            aria-label="Rel baju"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
              if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
            }}
          >
            {items.map((it, i) => {
              const on = i === a;
              const floor = it.category === "alas-kaki";
              const rot = on ? 0 : (i < a ? 1 : -1) * (peek === i ? 28 : 66);
              return (
                <li
                  key={it.id}
                  className={`relative h-[252px] shrink-0 [perspective:1000px] md:h-[372px] ${on ? "w-[220px] md:w-[320px]" : "w-[56px] md:w-[80px]"}`}
                  style={{ zIndex: on ? 50 : peek === i ? 45 : 40 - Math.abs(i - a), transition: `width 700ms ${EASE}` }}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setPeek(i)}
                    onMouseLeave={() => setPeek(null)}
                    onFocus={(e) => e.currentTarget.matches(":focus-visible") && go(i)}
                    onClick={() => (on ? onOpen(it.id) : go(i))}
                    aria-label={on ? `Lihat detail ${it.name}` : it.name}
                    aria-current={on || undefined}
                    className="absolute top-0 left-1/2 flex w-[220px] cursor-pointer flex-col items-center outline-none [transform-style:preserve-3d] focus-visible:[&>div]:ring-2 focus-visible:[&>div]:ring-white/70 md:w-[320px]"
                    style={{ transform: `translateX(-50%) rotateY(${rot}deg) scale(${on ? 1 : 0.93})`, transformOrigin: "50% 0", transition: `transform 800ms ${EASE}` }}
                  >
                    <Hanger className={floor ? "invisible" : ""} />
                    <div className="relative h-[220px] w-full rounded-xl md:h-[340px]">
                      <Image
                        src={it.imageUrl}
                        alt=""
                        fill
                        unoptimized
                        sizes="320px"
                        className={`object-contain ${floor ? "object-bottom p-6" : "object-top"}`}
                        style={{ filter: `brightness(${on || peek === i ? 1 : 0.8}) drop-shadow(0 14px 14px rgba(60,35,20,${on ? 0.4 : 0.25}))`, transition: `filter 700ms ${EASE}` }}
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="flex justify-center" aria-hidden>
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className={`flex flex-col items-center ${i ? "-ml-3" : ""} ${i >= 4 ? "hidden md:flex" : ""}`}>
                <Hanger />
                <div className="h-[150px] w-[96px] rounded-t-[22px] rounded-b-md border border-dashed border-white/45 md:h-[190px] md:w-[116px]" />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* keterangan baju aktif */}
      <div className="relative mt-3 grid min-h-[52px] justify-items-center text-center text-white" aria-live="polite">
        {cur && (
          <>
            <p className="text-[15px] font-semibold">{cur.name}</p>
            <p className="text-[12px] text-white/75">
              {CATEGORY_LABEL[cur.category as Category]} · {material(cur.material)}
              {cur.warmth !== null ? ` · Hangat ${cur.warmth}/5` : ""}
            </p>
          </>
        )}
      </div>

      <div className="relative mt-3 flex flex-wrap items-end justify-between gap-3 text-white">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] md:text-3xl">Lemarimu</h1>
          <p className="text-[13px] text-white/80">{items.length ? `${items.length} baju tersimpan` : "Rel masih kosong"}</p>
        </div>
        <div className="flex items-center gap-2">
          {cur && (
            <>
              <button type="button" onClick={() => step(-1)} disabled={a === 0} aria-label="Baju sebelumnya" className="grid h-9 w-9 place-items-center rounded-full border border-white/40 hover:bg-white/15 disabled:opacity-40">←</button>
              <button type="button" onClick={() => step(1)} disabled={a === items.length - 1} aria-label="Baju berikutnya" className="grid h-9 w-9 place-items-center rounded-full border border-white/40 hover:bg-white/15 disabled:opacity-40">→</button>
              <button type="button" onClick={() => onOpen(cur.id)} className="h-9 rounded-full bg-white px-4 text-[13px] font-semibold text-ink">Lihat detail</button>
            </>
          )}
          {!cur && (
            <Link href="/lemari/tambah" className="text-[13px] font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-white">Tambah baju →</Link>
          )}
        </div>
      </div>
    </div>
  );
}

/** Detail semi-3D: baju berputar masuk lalu miring mengikuti pointer. */
function Detail({ item, onClose, onDelete }: { item: ItemView; onClose: () => void; onDelete: (id: string) => Promise<boolean> }) {
  const tiltRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const raf = requestAnimationFrame(() => setShown(true));
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [onClose]);

  const tilt = (e: React.PointerEvent) => {
    const el = tiltRef.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${x * 22}deg`);
    el.style.setProperty("--rx", `${-y * 12}deg`);
  };

  const facts = [
    CATEGORY_LABEL[item.category as Category],
    material(item.material),
    item.thickness && cap(item.thickness),
    item.sleeve && `Lengan ${item.sleeve}`,
    item.waterproof && "Tahan air",
  ].filter(Boolean) as string[];

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="detail-name" className="fixed inset-0 z-50 overflow-y-auto bg-[#f3efe9]/95 backdrop-blur-sm">
      <button ref={closeRef} type="button" onClick={onClose} className="fixed top-4 right-4 z-10 h-10 rounded-full border border-ink/15 bg-white px-4 text-sm font-semibold md:top-6 md:right-6">
        Tutup ✕
      </button>
      <div className="mx-auto grid min-h-full max-w-6xl items-center gap-6 px-5 py-16 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <div
          className="relative grid place-items-center [perspective:1100px]"
          onPointerMove={tilt}
          onPointerLeave={() => { tiltRef.current?.style.setProperty("--rx", "0deg"); tiltRef.current?.style.setProperty("--ry", "0deg"); }}
        >
          <div
            ref={tiltRef}
            className="relative flex w-full max-w-[520px] flex-col items-center [transform-style:preserve-3d]"
            style={{
              transform: shown ? "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))" : "rotateY(-70deg) scale(.9)",
              opacity: shown ? 1 : 0,
              transformOrigin: "50% 0",
              transition: `transform ${shown ? "300ms" : "0ms"} ${EASE}, opacity 400ms ${EASE}`,
            }}
          >
            <Hanger className="h-9 w-[72px]" />
            <div className="relative aspect-[4/5] w-full" style={{ transform: "translateZ(30px)" }}>
              <Image
                src={item.imageUrl}
                alt={item.name}
                fill
                unoptimized
                sizes="520px"
                className="object-contain object-top"
                style={{ filter: "drop-shadow(0 28px 26px rgba(60,35,20,0.35))" }}
              />
            </div>
            <div aria-hidden className="mt-2 h-5 w-2/3 rounded-[50%] bg-[radial-gradient(closest-side,rgba(60,35,20,0.22),transparent)]" style={{ transform: "translateZ(-40px)" }} />
          </div>
        </div>

        <div className="grid content-center gap-5">
          <div>
            <p className="text-[12px] tracking-[0.18em] text-ink/50 uppercase">{CATEGORY_LABEL[item.category as Category]}</p>
            <h2 id="detail-name" className="mt-1 font-display text-4xl font-bold tracking-[-0.03em] md:text-5xl">{item.name}</h2>
            {item.warmth !== null && <p className="mt-3 text-[13px] text-ink/70"><Warmth value={item.warmth} /></p>}
          </div>
          <ul className="flex flex-wrap gap-1.5" aria-label="Label baju">
            {facts.map((f) => (
              <li key={f} className="rounded-full border border-ink/12 bg-white px-3 py-1.5 text-[13px]">{f}</li>
            ))}
          </ul>
          <div>
            <p className="mb-1.5 text-[12px] text-ink/50">Cocok untuk</p>
            <p className="text-[15px]">{item.formality.map(cap).join(" · ")}</p>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {confirm ? (
              <>
                <span className="text-[13px] text-ink/70">Hapus baju ini dari lemari?</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => { setBusy(true); if (!(await onDelete(item.id))) setBusy(false); }}
                  className="h-10 rounded-full bg-red-700 px-4 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {busy ? "Menghapus…" : "Ya, hapus"}
                </button>
                <button type="button" onClick={() => setConfirm(false)} className="h-10 rounded-full px-3 text-sm text-ink/70">Batal</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirm(true)} className="h-10 rounded-full border border-ink/15 px-4 text-sm text-ink/70 hover:border-red-700 hover:text-red-700">Hapus dari lemari</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Wardrobe({ initial, name }: { initial: ItemView[]; name: string }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("semua");
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const shown = filter === "semua" ? items : items.filter((i) => i.category === filter);
  const count = (f: (typeof FILTERS)[number]) => (f === "semua" ? items.length : items.filter((i) => i.category === f).length);
  const open = items.find((i) => i.id === openId);
  const close = useCallback(() => setOpenId(null), []);

  const remove = async (id: string) => {
    setError("");
    const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Baju belum bisa dihapus. Coba lagi.");
      return false;
    }
    setItems((list) => list.filter((i) => i.id !== id));
    setOpenId(null);
    return true;
  };

  return (
    <section className="mx-auto max-w-[1600px] px-3 pt-3 md:px-6 md:pt-6">
      <Rail items={items} name={name} onOpen={setOpenId} />

      {items.length > 0 && (
        <div className="mt-9 flex justify-center gap-5 overflow-x-auto px-2 md:gap-8" role="group" aria-label="Filter kategori">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`shrink-0 border-b pb-1.5 text-[13px] transition-colors ${filter === f ? "border-ink font-semibold text-ink" : "border-transparent text-ink/45 hover:text-ink/80"}`}
            >
              {f === "semua" ? "Semua" : CATEGORY_LABEL[f]} <span className="text-ink/35">{count(f)}</span>
            </button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="mt-4 text-center text-sm text-red-700">{error}</p>}

      {items.length === 0 ? (
        <div className="mx-auto mt-12 grid max-w-md justify-items-center gap-3 text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight">Gantungannya masih kosong</h2>
          <p className="max-w-[34ch] text-[15px] text-ink/60">Tambah beberapa baju supaya saran outfit memakai yang kamu punya.</p>
          <Link href="/lemari/tambah" className="mt-2 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white">Tambah baju pertamamu</Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-12 text-center text-sm text-ink/60">Belum ada {CATEGORY_LABEL[filter as Category].toLowerCase()} di lemarimu.</p>
      ) : (
        <ul className="mx-auto mt-8 grid max-w-[1400px] grid-cols-2 gap-x-3 gap-y-8 px-2 sm:grid-cols-3 md:grid-cols-4 md:gap-x-5 xl:grid-cols-5">
          {shown.map((it) => (
            <li key={it.id} className="group">
              <button type="button" onClick={() => setOpenId(it.id)} className="relative block aspect-square w-full overflow-hidden bg-[#f1efec] outline-offset-2" aria-label={`Lihat detail ${it.name}`}>
                <Image src={it.imageUrl} alt={it.name} fill unoptimized sizes="(min-width: 768px) 25vw, 50vw" className="object-contain p-5 transition-transform duration-500 group-hover:scale-[1.04] md:p-7" />
              </button>
              <p className="mt-2 truncate text-[13px] font-medium">
                {it.name} <span className="font-normal text-ink/45">({material(it.material)}{it.waterproof ? ", tahan air" : ""})</span>
              </p>
              <p className="mt-0.5 text-[12px] text-ink/60">
                {it.warmth !== null ? <Warmth value={it.warmth} /> : CATEGORY_LABEL[it.category as Category]}
              </p>
            </li>
          ))}
          <li>
            <Link href="/lemari/tambah" className="grid aspect-square place-items-center border border-dashed border-ink/20 text-[13px] font-medium text-ink/55 transition-colors hover:border-ink/50 hover:text-ink">
              + Tambah baju
            </Link>
          </li>
        </ul>
      )}

      {open && <Detail key={open.id} item={open} onClose={close} onDelete={remove} />}
    </section>
  );
}
