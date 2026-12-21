"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { classify, fetchWeather, THEMES, type EventKind, type GenderKind, type LiveWeather, type WeatherKind } from "@/lib/weather";
import Hero from "./Hero";
import Sections from "./Sections";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const motionQuery = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(motionQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export type WeatherState = { status: "idle" | "loading" | "ok" | "error"; live: LiveWeather | null; error: string };

export default function Landing() {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(motionQuery).matches, () => false);
  // outfit pembuka saat boot: Cewek · Kemarau · Santai; cuaca live baru dipakai setelah user mengetik kota
  const [weather, setWeather] = useState<WeatherKind>("kemarau");
  const [event, setEvent] = useState<EventKind>("santai");
  const [gender, setGender] = useState<GenderKind>("cewek");
  const [ws, setWs] = useState<WeatherState>({ status: "idle", live: null, error: "" });
  const [manual, setManual] = useState(false);
  const req = useRef<AbortController | null>(null);

  const lookup = useCallback(async (city: string) => {
    req.current?.abort();
    const ctl = new AbortController();
    req.current = ctl;
    setWs((s) => ({ ...s, status: "loading", error: "" }));
    try {
      const live = await fetchWeather(city, ctl.signal);
      setWs({ status: "ok", live, error: "" });
      setWeather(classify(live.code, live.temp));
      setManual(false);
    } catch (e) {
      if (ctl.signal.aborted) return;
      setWs((s) => ({ ...s, status: "error", error: e instanceof Error ? e.message : "Terjadi kesalahan." }));
    }
  }, []);

  // token warna tema ditween sebagai CSS variable → semua komponen ikut berubah
  const first = useRef(true);
  useGSAP(() => {
    const t = THEMES[weather];
    gsap.to(document.documentElement, {
      "--wx-bg": t.bg,
      "--wx-deep": t.deep,
      "--wx-soft": t.soft,
      duration: first.current || reduced ? 0 : 1.1,
      ease: "power2.inOut",
    });
    first.current = false;
  }, { dependencies: [weather, reduced] });

  // efek tumpuk (sekali): hero di-pin saat bagian bawahnya menyentuh bawah layar, lalu lembar konten
  // netral (#sheet) naik menutupinya; hero mengecil & meredup. Berlaku juga di HP (hero lebih tinggi dari layar).
  const main = useRef<HTMLElement>(null);
  const [heroActive, setHeroActive] = useState(true);
  useGSAP(() => {
    const hero = document.getElementById("top");
    const sheet = document.getElementById("sheet");
    const card = hero?.querySelector(".stack-card");
    const shade = card?.querySelector(".shade");
    if (!hero || !sheet || !card || !shade) return;
    ScrollTrigger.create({ trigger: hero, start: "bottom bottom", endTrigger: sheet, end: "top top", pin: true, pinSpacing: false });
    // hero tertutup penuh → hentikan render 3D (hemat GPU saat membaca section lain)
    ScrollTrigger.create({ trigger: sheet, start: "top top", onEnter: () => setHeroActive(false), onLeaveBack: () => setHeroActive(true) });
    if (reduced) return;
    gsap.timeline({ scrollTrigger: { trigger: sheet, start: "top bottom", end: "top top", scrub: 0.6 } })
      .fromTo(card, { scale: 1 }, { scale: 0.92, ease: "none" }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: 0.5, ease: "none" }, 0);
  }, { scope: main, dependencies: [reduced] });

  const pickWeather = (w: WeatherKind) => {
    setWeather(w);
    setManual(true);
  };

  return (
    <main ref={main}>
      <Hero
        weather={weather}
        event={event}
        gender={gender}
        onGender={setGender}
        ws={ws}
        manual={manual}
        reduced={reduced}
        active={heroActive}
        onWeather={pickWeather}
        onEvent={setEvent}
        onCity={lookup}
      />
      <Sections weather={weather} gender={gender} reduced={reduced} onPick={(w) => { pickWeather(w); window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); }} />
    </main>
  );
}
