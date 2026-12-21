"use client";
// Halaman Saran outfit: panggung 3D dengan outfit yang disusun dari lemari user, menurut cuaca (live/manual) & acara.
// Lemari belum lengkap → tampil outfit contoh dengan ajakan melengkapi lemari.
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { OUTFITS } from "@/lib/outfits";
import { samplePhoto } from "@/lib/stage-photo";
import { MATERIAL_LABEL, type Material, type Slot } from "@/lib/wardrobe";
import {
  classify, EVENT_LABEL, EVENT_ORDER, fetchWeather, GENDER_LABEL, GENDER_ORDER, THEMES, WEATHER_ORDER,
  type EventKind, type GenderKind, type LiveWeather, type WeatherKind,
} from "@/lib/weather";
import Backdrop, { TINT_HERO } from "../Backdrop";
import { Arrow, Pin, WEATHER_ICON } from "../Icons";
import { useWardrobeOutfit } from "../useWardrobeOutfit";
import AppHeader from "./AppHeader";

gsap.registerPlugin(useGSAP, SplitText);

const Stage = dynamic(() => import("../three/Stage"), { ssr: false, loading: () => null });

const mq = (q: string) => (cb: () => void) => {
  const m = window.matchMedia(q);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const WIDE = "(min-width: 768px)";
const SLOTS: Slot[] = ["outer", "top", "bottom", "shoes"];
const OPTIONAL: Slot[] = ["outer", "shoes"];
const SLOT_LABEL: Record<Slot, string> = { outer: "Luaran", top: "Atasan", bottom: "Bawahan", shoes: "Alas kaki" };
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

  const mine = useWardrobeOutfit(true, weather, event, live?.temp ?? null);
  const theme = THEMES[weather];
  const Icon = WEATHER_ICON[weather];
  const pick = mine.pick;
  const personal = mine.hasPick;
  const sample = OUTFITS[gender][weather][event];
  // lemari cukup → tunggu susunan pertama selesai (tanpa kedip ke outfit contoh)
  const photo = personal ? mine.photo : samplePhoto(`${gender}-${weather}-${event}`);
  const chosen = pick ? ([pick.outer, pick.top, pick.bottom, pick.shoes].filter(Boolean) as NonNullable<typeof pick.top>[]) : [];
  const title = pick ? [pick.outer ?? pick.top, pick.bottom].filter(Boolean).map((c) => c!.name).join(" + ") : personal ? "Menyusun outfit…" : sample.name;
  const reason = pick ? pick.notes.join(" ") : personal ? "" : sample.reason;
  const swapKey = pick ? chosen.map((c) => c.id).join("+") + pick.notes.join() : `${gender}-${weather}-${event}`;

  // mode atur sendiri mengikuti URL (/saran/atur) supaya menu "Atur outfit" di navbar ikut aktif
  const path = usePathname();
  const router = useRouter();
  const editing = path === "/saran/atur";
  const setEditing = (on: boolean) => router.push(on ? "/saran/atur" : "/saran", { scroll: false });
  const [slotOpen, setSlotOpen] = useState<Slot | null>(null);

  // ---- animasi ----
  const card = useRef<HTMLDivElement>(null);
  const h1 = useRef<HTMLHeadingElement>(null);
  const [vars] = useState(() => ({ "--wx-bg": THEMES.kemarau.bg, "--wx-deep": THEMES.kemarau.deep, "--wx-soft": THEMES.kemarau.soft }));
  // warna tema mengalir pelan saat cuaca berganti (variabel CSS ditween, semua komponen ikut)
  useGSAP(() => {
    gsap.to(card.current, { "--wx-bg": theme.bg, "--wx-deep": theme.deep, "--wx-soft": theme.soft, duration: reduced ? 0 : 1.1, ease: "power2.inOut" });
  }, { dependencies: [weather, reduced] });
  // outfit berganti: judul naik per kata, alasan & daftar baju masuk berurutan
  useGSAP(() => {
    if (reduced || !h1.current) return;
    const split = SplitText.create(h1.current, { type: "lines,words", mask: "lines" });
    gsap.from(split.words, { yPercent: 110, duration: 0.8, ease: "expo.out", stagger: 0.04 });
    gsap.fromTo(".s-in", { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out", stagger: 0.06, delay: 0.1, overwrite: true });
    return () => split.revert();
  }, { scope: card, dependencies: [swapKey, reduced] });

  return (
    <section className="px-2 pt-2 pb-6 md:p-3">
      <div
        ref={card}
        className="relative flex flex-col overflow-hidden rounded-[28px] bg-wx text-white md:block md:h-[calc(100svh-24px)] md:min-h-[720px]"
        style={vars as React.CSSProperties}
      >
        <Backdrop weather={weather} tint={TINT_HERO} inGlOnDesktop />

        <div className="relative z-20 px-5 pt-5 md:px-12 md:pt-8">
          <AppHeader name={name} light />
        </div>

        {/* kiri: outfit & alasannya */}
        <div className="relative z-10 order-2 -mt-4 px-5 md:order-none md:absolute md:top-1/2 md:left-12 md:mt-0 md:max-h-[calc(100%-190px)] md:w-[min(36vw,540px)] md:-translate-y-[44%] md:overflow-y-auto md:p-0 md:pr-2 [scrollbar-width:none]">
          <p className="eyebrow text-white/75">Saran outfit · {theme.label} · {EVENT_LABEL[event]}</p>
          <h1 key={swapKey} ref={h1} className="mt-2 font-display text-[clamp(1.7rem,3.6vw,3.4rem)] leading-[1.02] font-bold tracking-[-0.03em]" aria-live="polite">{title}</h1>
          <p key={`r-${swapKey}`} className="s-in mt-4 max-w-[42ch] text-[15px] leading-relaxed text-white/88">{reason}</p>

          {pick && (
            <ul className="mt-6 grid gap-2" aria-label="Baju dalam outfit">
              {SLOTS.filter((slot) => pick[slot] || (editing && OPTIONAL.includes(slot) && mine.options(slot).length > 0)).map((slot) => {
                const c = pick[slot];
                const open = editing && slotOpen === slot;
                const body = (
                  <>
                    {c ? (
                      // eslint-disable-next-line @next/next/no-img-element -- URL R2 bertanda tangan, sudah kecil
                      <img src={mine.urlOf(c.id)} alt="" className="h-14 w-14 shrink-0 rounded-2xl bg-white/85 object-contain p-1.5" />
                    ) : (
                      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-dashed border-white/50 text-lg" aria-hidden>+</span>
                    )}
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-[15px] font-semibold">
                        {c ? c.name : `Tambah ${SLOT_LABEL[slot].toLowerCase()}`}
                        {c && pick.outer && slot === "top" && <span className="ml-1.5 font-normal text-white/65">· dipakai di dalam</span>}
                      </span>
                      <span className="block text-[13px] text-white/70">
                        {c ? `${MATERIAL_LABEL[c.material as Material] ?? c.material}${c.warmth !== null ? ` · hangat ${c.warmth}/5` : ""}${c.waterproof ? " · tahan air" : ""}` : "Opsional"}
                      </span>
                    </span>
                    {editing && <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold">{open ? "Tutup" : "Ganti"}</span>}
                  </>
                );
                return (
                  <li key={`${swapKey}-${slot}`} className="s-in min-w-0 rounded-2xl bg-black/15 backdrop-blur">
                    {editing ? (
                      <button type="button" onClick={() => setSlotOpen(open ? null : slot)} aria-expanded={open} className="flex w-full items-center gap-4 rounded-2xl p-2.5 pr-3 transition-colors hover:bg-white/10">
                        {body}
                      </button>
                    ) : (
                      <div className="flex items-center gap-4 p-2.5 pr-4">{body}</div>
                    )}
                    {open && (
                      <div className="px-2 pb-2">
                        <div className="flex gap-2 overflow-x-auto pb-1" role="listbox" aria-label={`Pilih ${SLOT_LABEL[slot].toLowerCase()}`}>
                          {OPTIONAL.includes(slot) && (
                            <button type="button" role="option" aria-selected={!c} onClick={() => { mine.choose(slot, null); setSlotOpen(null); }} className={`grid w-[84px] shrink-0 place-items-center rounded-xl border border-dashed p-1.5 text-center text-[11px] ${!c ? "border-white bg-white/20" : "border-white/40 hover:bg-white/10"}`}>
                              Tanpa {SLOT_LABEL[slot].toLowerCase()}
                            </button>
                          )}
                          {mine.options(slot).map(({ item, ok }) => (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={item.id === c?.id}
                              onClick={() => { mine.choose(slot, item.id); setSlotOpen(null); }}
                              className={`relative w-[84px] shrink-0 rounded-xl bg-white/90 p-1.5 text-left text-ink transition-transform hover:-translate-y-0.5 ${item.id === c?.id ? "ring-2 ring-white" : ""}`}
                              title={ok ? "Cocok dengan cuaca & acara" : "Kurang cocok dengan cuaca atau acara"}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail lemari */}
                              <img src={mine.urlOf(item.id)} alt="" className="h-16 w-full object-contain" />
                              <span className="mt-1 block truncate text-[11px] font-medium">{item.name}</span>
                              <span className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${ok ? "bg-emerald-500" : "bg-amber-400"}`} aria-label={ok ? "cocok" : "kurang cocok"} />
                            </button>
                          ))}
                        </div>
                        <p className="mt-1 text-[11px] text-white/65"><span className="text-emerald-300">●</span> cocok untuk cuaca & acara ini <span className="ml-2 text-amber-300">●</span> kurang cocok</p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {pick && pick.warnings.length > 0 && (
            <ul key={`w-${swapKey}`} className="s-in mt-3 grid gap-1 rounded-2xl bg-[#f2c230]/15 px-4 py-3 text-[13px] text-[#ffe9a8]" aria-label="Catatan">
              {pick.warnings.map((w) => <li key={w}>⚠ {w}</li>)}
            </ul>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {pick && (
              <button type="button" className="chip" aria-pressed={editing} onClick={() => { setEditing(!editing); setSlotOpen(null); }}>
                {editing ? "Selesai" : "Atur sendiri"}
              </button>
            )}
            {pick && mine.custom && (
              <button type="button" className="chip" onClick={() => { mine.reset(); setSlotOpen(null); }}>Kembali ke saran</button>
            )}
            {pick && !editing && pick.variants > 1 && (
              <>
                <button type="button" className="chip h-10 w-10 px-0" onClick={() => mine.step(-1)} aria-label="Kombinasi sebelumnya"><Arrow dir="left" className="h-4 w-4" /></button>
                <button type="button" className="chip h-10 w-10 px-0" onClick={() => mine.step(1)} aria-label="Kombinasi berikutnya"><Arrow className="h-4 w-4" /></button>
                <span className="ml-1 hidden text-xs text-white/70 sm:inline">Kombinasi lain</span>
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
          {photo && <Stage photo={photo} weather={weather} reduced={reduced} active opaque={wide} key={wide ? "gl-bg" : "dom-bg"} />}
        </div>

        {/* kanan: cuaca & acara */}
        <div className="relative z-10 order-3 mt-6 grid gap-6 px-5 pb-7 md:order-none md:mt-0 md:absolute md:top-1/2 md:right-12 md:w-[340px] md:-translate-y-1/2 md:p-0 md:text-right">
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
