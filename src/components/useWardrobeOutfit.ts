"use client";
// Saran outfit dari lemari user yang login: ambil baju → baca warna dominan → pilih kombinasi untuk cuaca, suhu & acara
// → susun jadi foto 3D. Teks & foto berganti bersamaan (kombinasi baru baru tampil setelah fotonya selesai disusun).
import { useEffect, useMemo, useRef, useState } from "react";
import type { ItemView } from "@/lib/items";
import { composeOutfit } from "@/lib/compose";
import type { StagePhoto } from "@/lib/stage-photo";
import { assessOutfit, pickOutfit, rankSlot, type Combo, type Hsl, type Slot } from "@/lib/wardrobe";
import type { EventKind, WeatherKind } from "@/lib/weather";

const imageSrc = (id: string) => `/api/items/${id}/image`;
const COLOR_KEY = "wsi-item-colors";

/** Warna rata-rata piksel baju (abaikan latar transparan) → HSL. */
async function dominant(id: string): Promise<Hsl | null> {
  const img = new Image();
  img.src = imageSrc(id);
  await img.decode();
  const n = 48;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data;
  let r = 0, gr = 0, b = 0, k = 0;
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3] > 200) {
      r += d[i];
      gr += d[i + 1];
      b += d[i + 2];
      k++;
    }
  if (!k) return null;
  [r, gr, b] = [r / k / 255, gr / k / 255, b / k / 255];
  const max = Math.max(r, gr, b), min = Math.min(r, gr, b), l = (max + min) / 2, dd = max - min;
  const s = dd === 0 ? 0 : dd / (1 - Math.abs(2 * l - 1));
  const h = dd === 0 ? 0 : max === r ? 60 * (((gr - b) / dd + 6) % 6) : max === gr ? 60 * ((b - r) / dd + 2) : 60 * ((r - gr) / dd + 4);
  return { h, s, l };
}

export function useWardrobeOutfit(enabled: boolean, weather: WeatherKind, event: EventKind, temp: number | null) {
  const [items, setItems] = useState<ItemView[] | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const ctl = new AbortController();
    fetch("/api/items", { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items: ItemView[] }) => setItems(d.items))
      .catch(() => undefined);
    return () => ctl.abort();
  }, [enabled]);

  // warna per baju: dihitung sekali lalu disimpan di browser (foto per id tidak berubah)
  const [colors, setColors] = useState<Record<string, Hsl>>({});
  useEffect(() => {
    if (!items?.length) return;
    let live = true;
    const saved: Record<string, Hsl> = JSON.parse(localStorage.getItem(COLOR_KEY) ?? "{}");
    const missing = items.filter((i) => !saved[i.id]);
    Promise.all(missing.map((i) => dominant(i.id).then((c) => c && (saved[i.id] = c)).catch(() => undefined))).then(() => {
      if (!live) return;
      localStorage.setItem(COLOR_KEY, JSON.stringify(saved));
      setColors(saved);
    });
    return () => {
      live = false;
    };
  }, [items]);

  // varian & pilihan manual direset setiap cuaca/acara berganti
  const key = `${weather}-${event}`;
  const [v, setV] = useState({ key, n: 0 });
  const n = v.key === key ? v.n : 0;
  const [ov, setOv] = useState<{ key: string; o: Partial<Record<Slot, string | null>> }>({ key, o: {} });
  const o = useMemo(() => (ov.key === key ? ov.o : {}), [ov, key]);
  const custom = Object.keys(o).length > 0;

  const list = enabled ? items : null;
  const ctx = useMemo(() => ({ season: weather, event, temp, colors }), [weather, event, temp, colors]);
  const auto = useMemo(() => (list ? pickOutfit(list, ctx, n) : null), [list, ctx, n]);

  // saran otomatis + bagian yang diganti user
  const pick = useMemo(() => {
    if (!auto || !list) return null;
    const find = (id: string | null | undefined) => (id ? (list.find((i) => i.id === id) ?? null) : null);
    const c: Combo<ItemView> = {
      outer: "outer" in o ? find(o.outer) : auto.outer,
      top: "top" in o ? find(o.top) : auto.top,
      bottom: find(o.bottom) ?? auto.bottom,
      shoes: "shoes" in o ? find(o.shoes) : auto.shoes,
    };
    if (!c.outer && !c.top) c.top = auto.top ?? find(rankSlot(list, "top", ctx)[0]?.item.id);
    const a = assessOutfit(c, ctx);
    return { ...c, variants: auto.variants, notes: custom ? a.notes : auto.notes, warnings: a.warnings };
  }, [auto, list, o, ctx, custom]);

  // susun foto; simpan per kombinasi supaya bolak-balik tidak menyusun ulang
  const cache = useRef(new Map<string, StagePhoto>());
  const [shown, setShown] = useState<{ key: string; photo: StagePhoto; pick: NonNullable<typeof pick> } | null>(null);
  const upper = pick ? (pick.outer ?? pick.top) : null;
  const comboKey = pick && upper ? [upper.id, pick.bottom.id, pick.shoes?.id].join("+") : "";
  useEffect(() => {
    if (!pick || !upper) return;
    let live = true;
    const hit = cache.current.get(comboKey);
    (hit ? Promise.resolve(hit) : composeOutfit({ upper, bottom: pick.bottom, shoes: pick.shoes }, imageSrc))
      .then((p) => {
        cache.current.set(comboKey, p);
        if (live) setShown({ key: comboKey, photo: p, pick });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // pick berubah identitas tiap render memo; isi yang menentukan foto = comboKey (+ catatan ikut pick terbaru)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comboKey, pick]);

  useEffect(() => {
    const c = cache.current;
    return () => c.forEach((p) => [p.map, p.depth].forEach((u) => URL.revokeObjectURL(u)));
  }, []);

  return {
    loaded: list !== null,
    count: list?.length ?? 0,
    /** kombinasi yang sedang tampil (teks & foto selalu sepasang) */
    pick: pick ? (shown?.pick ?? null) : null,
    photo: pick ? (shown?.photo ?? null) : null,
    hasPick: !!pick,
    composing: !!pick && shown?.key !== comboKey,
    custom,
    step: (d: number) => {
      setOv({ key, o: {} });
      setV({ key, n: auto ? (((n + d) % auto.variants) + auto.variants) % auto.variants : 0 });
    },
    /** ganti satu bagian (null = lepas; hanya untuk luaran/alas kaki) */
    choose: (slot: Slot, id: string | null) => setOv({ key, o: { ...o, [slot]: id } }),
    reset: () => setOv({ key, o: {} }),
    options: (slot: Slot) => (list ? rankSlot(list, slot, ctx) : []),
    urlOf: (id: string) => list?.find((i) => i.id === id)?.imageUrl ?? imageSrc(id),
  };
}
