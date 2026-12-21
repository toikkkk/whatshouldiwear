"use client";
// Saran outfit dari lemari user yang login: ambil baju → pilih kombinasi untuk cuaca & acara → susun jadi foto 3D.
import { useEffect, useMemo, useRef, useState } from "react";
import type { ItemView } from "@/lib/items";
import { composeOutfit } from "@/lib/compose";
import type { StagePhoto } from "@/lib/stage-photo";
import { pickOutfit } from "@/lib/wardrobe";
import type { EventKind, WeatherKind } from "@/lib/weather";

const imageSrc = (id: string) => `/api/items/${id}/image`;

export function useWardrobeOutfit(enabled: boolean, weather: WeatherKind, event: EventKind) {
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

  // varian direset setiap cuaca/acara berganti
  const key = `${weather}-${event}`;
  const [v, setV] = useState({ key, n: 0 });
  const n = v.key === key ? v.n : 0;

  const list = enabled ? items : null;
  const pick = useMemo(() => (list ? pickOutfit(list, weather, event, n) : null), [list, weather, event, n]);
  const nextPick = useMemo(() => (list && pick && pick.variants > 1 ? pickOutfit(list, weather, event, n + 1) : null), [list, pick, weather, event, n]);

  // susun foto; simpan per kombinasi supaya bolak-balik tidak menyusun ulang
  const cache = useRef(new Map<string, StagePhoto>());
  const [photo, setPhoto] = useState<StagePhoto | null>(null);
  const upper = pick ? (pick.outer ?? pick.top)! : null;
  const comboKey = pick ? [upper!.id, pick.bottom.id, pick.shoes?.id].join("+") : "";
  useEffect(() => {
    if (!pick || !upper) return;
    const hit = cache.current.get(comboKey);
    if (hit) {
      setPhoto(hit);
      return;
    }
    let live = true;
    composeOutfit({ upper, bottom: pick.bottom, shoes: pick.shoes }, imageSrc)
      .then((p) => {
        cache.current.set(comboKey, p);
        if (live) setPhoto(p);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // comboKey mewakili isi pick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comboKey]);

  useEffect(() => {
    const c = cache.current;
    return () => c.forEach((p) => [p.map, p.depth].forEach((u) => URL.revokeObjectURL(u)));
  }, []);

  const ready = !!pick && !!photo && photo.id === `lemari:${comboKey}`;
  return {
    loaded: list !== null,
    count: list?.length ?? 0,
    pick,
    nextPick,
    photo: ready ? photo : null,
    // selama kombinasi baru disusun, tetap tampilkan susunan sebelumnya
    lastPhoto: photo,
    step: (d: number) => setV({ key, n: Math.max(0, n + d) }),
    urlOf: (id: string) => list?.find((i) => i.id === id)?.imageUrl ?? imageSrc(id),
  };
}
