"use client";
// Halaman Saran outfit: panggung 3D dengan outfit yang disusun dari lemari user, menurut cuaca (live/manual) & acara.
// Lemari belum lengkap → tampil outfit contoh dengan ajakan melengkapi lemari.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { OUTFITS } from "@/lib/outfits";
import { samplePhoto } from "@/lib/stage-photo";
import { MATERIAL_LABEL, type Material } from "@/lib/wardrobe";
import {
  classify, EVENT_LABEL, EVENT_ORDER, fetchWeather, GENDER_LABEL, GENDER_ORDER, THEMES, WEATHER_ORDER,
  type EventKind, type GenderKind, type LiveWeather, type WeatherKind,
} from "@/lib/weather";
import Backdrop, { TINT_HERO } from "../Backdrop";
import { Arrow, Pin, WEATHER_ICON } from "../Icons";
import { useWardrobeOutfit } from "../useWardrobeOutfit";
import AppHeader from "./AppHeader";

const Stage = dynamic(() => import("../three/Stage"), { ssr: false, loading: () => null });

const mq = (q: string) => (cb: () => void) => {
  const m = window.matchMedia(q);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const WIDE = "(min-width: 768px)";
const REDUCE = "(prefers-reduced-motion: reduce)";

export default function Suggest({ name }: { name: string }) {
  const wide = useSyncExternalStore(mq(WIDE), () => matchMedia(WIDE).matches, () => true);
  const reduced = useSyncExternalStore(mq(REDUCE), () => matchMedia(REDUCE).matches, () => false);
  const [weather, setWeather] = useState<WeatherKind>("kemarau");
  const [event, setEvent] = useState<EventKind>("santai");
  const [gender, setGender] = useState<GenderKind>("cewek");
  const [city, setCity] = useState("");
  const [live, setLive] = useState<LiveWeather | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const req = useRef<AbortController | null>(null);

  const lookup = useCallback(async (q: string) => {
    req.current?.abort();
    const ctl = new AbortController();
    req.current = ctl;
    setStatus("loading");
    setError("");
    try {
      const w = await fetchWeather(q, ctl.signal);
      setLive(w);
      setWeather(classify(w.code, w.temp));
      setStatus("idle");
    } catch (e) {
      if (ctl.signal.aborted) return;
      setError(e instanceof Error ? e.message : "Cuaca belum bisa dimuat.");
      setStatus("error");
    }
  }, []);

  const mine = useWardrobeOutfit(true, weather, event);
  const theme = THEMES[weather];
  const Icon = WEATHER_ICON[weather];
  const pick = mine.pick;
  const personal = !!pick;
  const sample = OUTFITS[gender][weather][event];
  const photo = (personal ? mine.photo ?? mine.lastPhoto : null) ?? samplePhoto(`${gender}-${weather}-${event}`);
  const chosen = pick ? ([pick.outer, pick.top, pick.bottom, pick.shoes].filter(Boolean) as NonNullable<typeof pick.top>[]) : [];
  const warm = chosen.map((c) => c.warmth).filter((w): w is number => w !== null);
  const avg = warm.length ? Math.round((warm.reduce((a, b) => a + b, 0) / warm.length) * 10) / 10 : null;
  const offEvent = chosen.filter((c) => !c.formality.includes(event));
  const waterproof = chosen.some((c) => c.waterproof);

  const title = personal ? [pick.outer ?? pick.top, pick.bottom].filter(Boolean).map((c) => c!.name).join(" + ") : sample.name;
  const reason = personal
    ? [
        avg !== null && `Rata-rata hangat ${avg}/5, pas untuk cuaca ${theme.label.toLowerCase()}.`,
        weather === "hujan" && (waterproof ? "Ada yang tahan air untuk jalan basah." : "Belum ada baju tahan air di lemarimu, bawa payung ya."),
        offEvent.length ? `Belum ada ${offEvent.map((c) => c.name.toLowerCase()).join(", ")} yang berlabel ${EVENT_LABEL[event].toLowerCase()}, jadi dipilih yang paling dekat.` : `Semua cocok untuk acara ${EVENT_LABEL[event].toLowerCase()}.`,
      ].filter(Boolean).join(" ")
    : sample.reason;

  return (
    <section className="mx-auto max-w-[1600px] px-3 pt-3 pb-6 md:px-6 md:pt-6">
      <div
        className="relative flex flex-col overflow-hidden rounded-[28px] bg-wx text-white md:block md:h-[calc(100svh-48px)] md:min-h-[700px]"
        style={{ "--wx-bg": theme.bg, "--wx-deep": theme.deep, "--wx-soft": theme.soft } as React.CSSProperties}
      >
        <Backdrop weather={weather} tint={TINT_HERO} inGlOnDesktop />

        <div className="relative z-20 px-5 pt-5 md:px-12 md:pt-8">
          <AppHeader name={name} light />
        </div>

        {/* kiri: outfit & alasannya */}
        <div className="relative z-10 order-2 -mt-4 px-5 md:order-none md:absolute md:top-1/2 md:left-12 md:mt-0 md:w-[min(32vw,440px)] md:-translate-y-1/2 md:p-0">
          <p className="eyebrow text-white/75">Saran outfit · {theme.label} · {EVENT_LABEL[event]}</p>
          <h1 className="mt-2 font-display text-[clamp(1.7rem,3.6vw,3.4rem)] leading-[1.02] font-bold tracking-[-0.03em]" aria-live="polite">{title}</h1>
          <p className="mt-4 max-w-[42ch] text-[15px] leading-relaxed text-white/88">{reason}</p>

          {personal && (
            <ul className="mt-6 grid gap-2" aria-label="Baju dalam outfit">
              {chosen.map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-black/15 p-2 pr-4 backdrop-blur">
                  {/* eslint-disable-next-line @next/next/no-img-element -- URL R2 bertanda tangan, sudah kecil */}
                  <img src={mine.urlOf(c.id)} alt="" className="h-11 w-11 rounded-xl bg-white/85 object-contain p-1" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{c.name}</span>
                    <span className="block text-[12px] text-white/70">
                      {MATERIAL_LABEL[c.material as Material] ?? c.material}
                      {c.warmth !== null ? ` · hangat ${c.warmth}/5` : ""}
                      {c.waterproof ? " · tahan air" : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {personal && pick.variants > 1 && (
              <>
                <button type="button" className="chip h-10 w-10 px-0" onClick={() => mine.step(-1)} aria-label="Kombinasi sebelumnya"><Arrow dir="left" className="h-4 w-4" /></button>
                <button type="button" className="chip h-10 w-10 px-0" onClick={() => mine.step(1)} aria-label="Kombinasi berikutnya"><Arrow className="h-4 w-4" /></button>
                <span className="ml-1 text-xs text-white/70">Kombinasi lain dari lemarimu</span>
              </>
            )}
            {!personal && mine.loaded && (
              <p className="rounded-2xl bg-black/20 px-4 py-3 text-[13px] leading-snug backdrop-blur">
                Ini outfit contoh. Lemarimu ({mine.count} baju) belum punya atasan dan bawahan yang lengkap.{" "}
                <Link href="/lemari/tambah" className="font-semibold underline underline-offset-2">Tambah baju →</Link>
              </p>
            )}
            {!mine.loaded && <p className="text-[13px] text-white/75">Membuka lemarimu…</p>}
          </div>
        </div>

        {/* tengah: panggung 3D */}
        <div className="relative z-0 order-1 h-[60svh] min-h-[420px] md:order-none md:absolute md:inset-0 md:h-auto">
          <Stage photo={photo} weather={weather} reduced={reduced} active opaque={wide} key={wide ? "gl-bg" : "dom-bg"} />
        </div>

        {/* kanan: cuaca & acara */}
        <div className="relative z-10 order-3 mt-6 grid gap-6 px-5 pb-7 md:order-none md:mt-0 md:absolute md:top-1/2 md:right-12 md:w-[300px] md:-translate-y-1/2 md:p-0 md:text-right">
          <div>
            <p className="font-display text-6xl leading-none font-semibold tracking-tight">
              {live ? `${live.temp}°` : <Icon className="inline h-14 w-14" />}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-white/85 md:justify-end" aria-live="polite">
              <Pin className="h-4 w-4" />
              {status === "loading" ? "Memuat cuaca…" : live ? `${live.city} · ${live.label}` : "Pilih cuaca atau ketik kotamu"}
            </p>
          </div>

          <form
            className="flex items-center gap-2 rounded-full bg-black/18 p-1.5 pl-5 backdrop-blur focus-within:ring-2 focus-within:ring-white/70"
            onSubmit={(e) => {
              e.preventDefault();
              if (city.trim()) lookup(city);
            }}
          >
            <label htmlFor="saran-city" className="sr-only">Nama kota</label>
            <input
              id="saran-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Kota, mis. Malang"
              autoComplete="address-level2"
              maxLength={80}
              className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/65 focus:outline-none"
            />
            <button type="submit" className="btn-light h-10 px-4" disabled={status === "loading"}>{status === "loading" ? "…" : "Cek"}</button>
          </form>
          {status === "error" && <p role="alert" className="rounded-2xl bg-black/25 px-4 py-2.5 text-left text-sm">{error} Pilih cuaca secara manual.</p>}

          <fieldset>
            <legend className="eyebrow mb-3 text-white/75 md:ml-auto">Cuacanya</legend>
            <div className="flex gap-2 md:justify-end">
              {WEATHER_ORDER.map((w) => {
                const I = WEATHER_ICON[w];
                return (
                  <button key={w} type="button" className="chip h-11 w-11 px-0" aria-pressed={w === weather} aria-label={THEMES[w].label} title={THEMES[w].label} onClick={() => { setWeather(w); setLive(null); }}>
                    <I className="h-5 w-5" />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="eyebrow mb-3 text-white/75 md:ml-auto">Mau ke mana?</legend>
            <div className="flex flex-wrap gap-2 md:justify-end">
              {EVENT_ORDER.map((e) => (
                <button key={e} type="button" className="chip" aria-pressed={e === event} onClick={() => setEvent(e)}>{EVENT_LABEL[e]}</button>
              ))}
            </div>
          </fieldset>

          {!personal && (
            <fieldset>
              <legend className="eyebrow mb-3 text-white/75 md:ml-auto">Contoh untuk</legend>
              <div className="flex gap-2 md:justify-end">
                {GENDER_ORDER.map((g) => (
                  <button key={g} type="button" className="chip" aria-pressed={g === gender} onClick={() => setGender(g)}>{GENDER_LABEL[g]}</button>
                ))}
              </div>
            </fieldset>
          )}
        </div>

        <p className="relative z-10 hidden px-12 pb-7 text-center text-xs text-white/70 md:absolute md:inset-x-0 md:bottom-0 md:block">
          {personal ? `Disusun dari lemarimu · ${mine.count} baju · geser foto untuk memiringkan` : "Outfit contoh · geser foto untuk memiringkan"}
        </p>
      </div>
    </section>
  );
}
