"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { OUTFITS } from "@/lib/outfits";
import { samplePhoto } from "@/lib/stage-photo";
import { EVENT_LABEL, EVENT_ORDER, GENDER_LABEL, GENDER_ORDER, THEMES, WEATHER_ORDER, type EventKind, type GenderKind, type WeatherKind } from "@/lib/weather";
import { authClient } from "@/lib/auth-client";
import Backdrop, { TINT_HERO } from "./Backdrop";
import AppNav from "./wardrobe/AppNav";
import { Arrow, Pin, WEATHER_ICON } from "./Icons";
import type { WeatherState } from "./Landing";

const Stage = dynamic(() => import("./three/Stage"), {
  ssr: false,
  loading: () => null,
});

const WIDE = "(min-width: 768px)";
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

type Props = {
  weather: WeatherKind;
  event: EventKind;
  gender: GenderKind;
  onGender: (g: GenderKind) => void;
  ws: WeatherState;
  manual: boolean;
  reduced: boolean;
  active: boolean;
  onWeather: (w: WeatherKind) => void;
  onEvent: (e: EventKind) => void;
  onCity: (city: string) => void;
};

const NAV = [
  { href: "#top", label: "Beranda" },
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#suasana", label: "Suasana" },
  { href: "#fitur", label: "Fitur" },
];

export default function Hero({ weather, event, gender, onGender, ws, manual, reduced, active, onWeather, onEvent, onCity }: Props) {
  const root = useRef<HTMLElement>(null);
  const session = authClient.useSession().data;
  const signedIn = !!session;
  // desktop: kanvas memenuhi hero → latar digambar di WebGL; HP: kanvas kecil di atas latar DOM
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
  const h1 = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const [city, setCity] = useState("");
  const theme = THEMES[weather];
  const outfit = OUTFITS[gender][weather][event];
  const idx = EVENT_ORDER.indexOf(event);
  const step = (d: number) => onEvent(EVENT_ORDER[(idx + d + EVENT_ORDER.length) % EVENT_ORDER.length]);
  const nextEvent = EVENT_ORDER[(idx + 1) % EVENT_ORDER.length];
  const next = OUTFITS[gender][weather][nextEvent];

  useGSAP(() => {
    // elemen intro disembunyikan lewat CSS sejak awal (tanpa kedip sebelum hydrate), lalu dimunculkan di sini
    if (reduced) {
      gsap.set(".intro-card, .intro-nav, .intro-item", { autoAlpha: 1 });
      return;
    }
    gsap.timeline({ defaults: { ease: "expo.out" } })
      .fromTo(".intro-card", { scale: 0.97, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.1 })
      .fromTo(".intro-nav", { y: -20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.06 }, "-=0.75")
      .fromTo(".intro-item", { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.07 }, "-=0.7");
  }, { scope: root, dependencies: [reduced] });

  // judul berganti per cuaca: elemen di-key ulang, lalu dipecah per kata dan dinaikkan
  useGSAP(() => {
    if (!h1.current) return;
    gsap.set(h1.current, { autoAlpha: 1 });
    if (reduced) return;
    const split = SplitText.create(h1.current, { type: "lines,words", mask: "lines" });
    gsap.from(split.words, { yPercent: 115, duration: 1, ease: "expo.out", stagger: 0.05, delay: first.current ? 0.45 : 0.1 });
    first.current = false;
    return () => split.revert();
  }, { dependencies: [weather, reduced] });

  useGSAP(() => {
    if (reduced) return;
    // fromTo: klik cepat beruntun tidak meninggalkan teks setengah transparan
    gsap.fromTo(".swap-in", { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out", stagger: 0.05, overwrite: true });
  }, { scope: root, dependencies: [weather, event, gender, reduced] });

  // parallax: latar (jauh) bergeser berlawanan arah kursor, outfit (dekat) tetap → kedalaman terasa
  useGSAP(() => {
    if (reduced) return;
    const el = root.current!.querySelector(".backdrop");
    const xTo = gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" });
    const move = (e: PointerEvent) => {
      xTo((e.clientX / window.innerWidth - 0.5) * -28);
      yTo((e.clientY / window.innerHeight - 0.5) * -18);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, { scope: root, dependencies: [reduced] });

  const live = ws.live;
  const Icon = WEATHER_ICON[weather];
  const cityForm = (id: string) => (
    <form
            className="intro-item mt-5 flex max-w-[420px] md:mt-7 items-center gap-2 rounded-full bg-black/18 p-1.5 pl-5 backdrop-blur focus-within:ring-2 focus-within:ring-white/70"
            onSubmit={(e) => {
              e.preventDefault();
              onCity(city);
            }}
          >
            <label htmlFor={id} className="sr-only">Nama kota</label>
            <input
              id={id}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ketik kota, mis. Malang"
              autoComplete="address-level2"
              maxLength={80}
              className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/65 focus:outline-none"
            />
            <button type="submit" className="btn-light" disabled={ws.status === "loading"}>
              {ws.status === "loading" ? "Mencari…" : "Cek outfit"}
              <Arrow className="h-4 w-4" />
            </button>
          </form>
  );

  return (
    <section id="top" ref={root} className="relative bg-wx-deep p-2.5 sm:p-4 md:h-svh md:min-h-[680px]">
      <div className="intro-card stack-card relative flex flex-col overflow-hidden rounded-[28px] bg-wx text-white md:block md:h-full">
        {/* latar foto bokeh per musim (di luar fokus); kelas "backdrop" dipakai parallax */}
        <Backdrop weather={weather} tint={TINT_HERO} className="backdrop" inGlOnDesktop />

        <header className="relative z-20 flex items-center justify-between gap-4 px-5 pt-5 md:px-10 md:pt-7">
          <a href="#top" className="intro-nav flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-[11px] font-extrabold text-wx">WSI</span>
            <span className="hidden sm:inline">WhatShouldIWear</span>
          </a>
          {/* wadah selalu dirender: elemen intro yang muncul setelah animasi pembuka akan tetap tersembunyi */}
          <div className="intro-nav">
          {signedIn ? (
            <AppNav />
          ) : (
          <nav aria-label="Navigasi utama" className="intro-nav hidden rounded-full bg-black/15 p-1 backdrop-blur md:flex">
            {NAV.map((n, i) => (
              <a key={n.href} href={n.href} className={`rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${i === 0 ? "bg-white text-ink" : "text-white/85 hover:bg-white/15"}`}>
                {n.label}
              </a>
            ))}
          </nav>
          )}
          </div>
          <div className="flex items-center gap-3">
            {/* di HP teks cuaca hanya tampil setelah ada data, supaya header tidak sesak */}
            <p className={`intro-nav items-center gap-1.5 text-[13px] text-white/85 ${live || ws.status === "loading" ? "flex" : "hidden sm:flex"}`} aria-live="polite">
              <Pin className="h-4 w-4" />
              {ws.status === "loading" ? "Memuat cuaca…" : live ? `${live.city} · ${live.temp}°C` : "Ketik kotamu untuk cuaca live"}
            </p>
            <div className="intro-nav">
            {signedIn ? (
              <span className="hidden text-[13px] text-white/85 sm:inline">Hai, {session.user.name.split(" ")[0]}</span>
            ) : (
              <Link href="/masuk" className="inline-flex h-9 items-center rounded-full bg-white px-4 text-[13px] font-semibold text-ink transition-transform hover:-translate-y-0.5">
                Masuk
              </Link>
            )}
            </div>
          </div>
        </header>

        {/* kiri: judul + input kota */}
        <div className="relative z-10 px-5 pt-4 md:absolute md:left-10 md:top-1/2 md:w-[min(36vw,500px)] md:-translate-y-1/2 md:p-0">
          <div className="intro-item mb-6 hidden items-center gap-2 md:flex">
            <button type="button" className="chip h-9 w-9 px-0" onClick={() => step(-1)} aria-label="Outfit sebelumnya">
              <Arrow dir="left" className="h-4 w-4" />
            </button>
            <button type="button" className="chip h-9 w-9 px-0" onClick={() => step(1)} aria-label="Outfit berikutnya">
              <Arrow className="h-4 w-4" />
            </button>
            <span className="ml-2 text-xs text-white/70">Ganti outfit · geser foto untuk memiringkan</span>
          </div>
          <h1 key={weather} ref={h1} className="intro-split font-display text-[clamp(1.75rem,5.2vw,4.6rem)] leading-[0.98] font-bold tracking-[-0.03em]">
            {theme.headline[0]}
            <br />
            {theme.headline[1]}
          </h1>
          <p className="intro-item mt-5 hidden max-w-[36ch] text-[15px] leading-relaxed text-white/88 md:block">
            Ketik kotamu, pilih acaramu. Kami cek cuaca saat ini dan menyusun outfit dari pakaian yang cocok, lengkap dengan alasannya.
          </p>
          <div className="hidden md:block">{cityForm("city")}</div>
          {ws.status === "error" && (
            <p role="alert" className="mt-3 max-w-[420px] rounded-2xl bg-black/25 px-4 py-2.5 text-sm">
              {ws.error} Kamu tetap bisa pilih cuaca secara manual.
            </p>
          )}
        </div>

        {/* tengah: model 3D */}
        <div className="relative z-0 -mt-2 h-[60svh] min-h-[420px] md:absolute md:inset-0 md:mt-0 md:h-auto">
          <Stage photo={samplePhoto(`${gender}-${weather}-${event}`)} weather={weather} reduced={reduced} active={active} opaque={wide} key={wide ? "gl-bg" : "dom-bg"} />
        </div>

        {/* kanan: suhu, cuaca, acara */}
        <div className="relative z-10 order-4 -mx-0 flex flex-nowrap items-center gap-x-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:order-none [&>fieldset]:shrink-0 md:absolute md:right-10 md:top-1/2 md:block md:w-[250px] md:-translate-y-1/2 md:p-0 md:text-right">
          <div className="intro-item hidden md:block">
            <p className="font-display text-6xl leading-none font-semibold tracking-tight">
              {live && !manual ? `${live.temp}°` : <Icon className="inline h-14 w-14" />}
            </p>
            <p className="mt-2 text-sm text-white/85">
              {manual ? `Mode manual · ${theme.label}` : live ? `${live.label} · lembap ${live.humidity}% · angin ${live.wind} km/j` : theme.label}
            </p>
          </div>

          <fieldset className="intro-item md:mt-6">
            <legend className="eyebrow sr-only mb-3 text-white/75 md:not-sr-only md:ml-auto">Untuk</legend>
            <div className="flex gap-2 md:justify-end">
              {GENDER_ORDER.map((g) => (
                <button key={g} type="button" className="chip" aria-pressed={g === gender} onClick={() => onGender(g)}>
                  {GENDER_LABEL[g]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="intro-item md:mt-6">
            <legend className="eyebrow sr-only mb-3 text-white/75 md:not-sr-only md:ml-auto">Cuacanya</legend>
            <div className="flex gap-2 md:justify-end">
              {WEATHER_ORDER.map((w) => {
                const I = WEATHER_ICON[w];
                return (
                  <button key={w} type="button" className="chip h-11 w-11 px-0" aria-pressed={w === weather} aria-label={THEMES[w].label} title={THEMES[w].label} onClick={() => onWeather(w)}>
                    <I className="h-5 w-5" />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="intro-item md:mt-6">
            <legend className="eyebrow sr-only mb-3 text-white/75 md:not-sr-only md:ml-auto">Mau ke mana?</legend>
            <div className="flex gap-2 md:flex-wrap md:justify-end">
              {EVENT_ORDER.map((e) => (
                <button key={e} type="button" className="chip" aria-pressed={e === event} onClick={() => onEvent(e)}>
                  {EVENT_LABEL[e]}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="relative z-10 order-5 px-5 pt-1 pb-6 md:hidden">{cityForm("city-m")}</div>

        {/* bawah: item, nama outfit + alasan, outfit berikutnya */}
        <div className="relative z-10 order-3 -mt-6 grid gap-6 px-5 pb-5 md:order-none md:mt-0 md:absolute md:inset-x-10 md:bottom-7 md:grid-cols-[1fr_minmax(0,1.3fr)_1fr] md:items-end md:p-0">
          <ul className="intro-item hidden flex-wrap gap-1.5 md:flex" aria-label="Item dalam outfit">
            {outfit.pieces.map((p) => (
              <li key={p} className="swap-in rounded-full bg-black/15 px-3 py-1 text-xs text-white/90">{p}</li>
            ))}
          </ul>
          <div className="intro-item text-center" aria-live="polite">
            <p className="swap-in eyebrow text-white/70">{theme.label} · {EVENT_LABEL[event]}</p>
            <div className="mt-1 flex items-center justify-center gap-3">
              <button type="button" className="chip h-9 w-9 shrink-0 px-0 md:hidden" onClick={() => step(-1)} aria-label="Outfit sebelumnya"><Arrow dir="left" className="h-4 w-4" /></button>
              <p className="swap-in font-display text-2xl font-semibold tracking-tight">{outfit.name}</p>
              <button type="button" className="chip h-9 w-9 shrink-0 px-0 md:hidden" onClick={() => step(1)} aria-label="Outfit berikutnya"><Arrow className="h-4 w-4" /></button>
            </div>
            <p className="swap-in mx-auto mt-1.5 max-w-[46ch] text-[13px] leading-snug text-white/85">{outfit.reason}</p>
          </div>
          <button
            type="button"
            onClick={() => onEvent(nextEvent)}
            className="intro-item group hidden md:flex items-center gap-3 justify-self-start rounded-2xl bg-black/15 p-3 pr-4 text-left backdrop-blur transition-colors hover:bg-black/25 md:justify-self-end"
          >
            <span className="flex -space-x-1.5" aria-hidden>
              {next.colors.map((c, i) => (
                <span key={i} className="h-7 w-7 rounded-full border-2 border-white/80" style={{ background: c }} />
              ))}
            </span>
            <span>
              <span className="block text-[11px] text-white/70">Untuk {EVENT_LABEL[nextEvent].toLowerCase()}</span>
              <span className="block text-sm font-semibold">{next.name}</span>
            </span>
            <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
