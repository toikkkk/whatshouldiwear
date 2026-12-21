"use client";
// "Cara kerja" sebagai demo: mockup HP memperagakan 3 langkah (ketik kota → pilih acara → dapat outfit).
// Desktop: section di-pin dan timeline digerakkan scroll. HP: timeline diputar sekali saat terlihat.
// Langkah aktif dihitung dari progres timeline (bukan tween opacity) supaya selalu sinkron.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { TextPlugin } from "gsap/TextPlugin";
import Image from "next/image";
import { useRef, useState } from "react";
import { OUTFITS } from "@/lib/outfits";
import { EVENT_LABEL, EVENT_ORDER, THEMES, type GenderKind } from "@/lib/weather";
import { Mountain, Pin, Rain, Sun } from "./Icons";

gsap.registerPlugin(TextPlugin);

const STEPS = [
  { title: "Ketik kotamu", body: "Kami ambil suhu, hujan, kelembapan, dan angin saat ini dari Open-Meteo, lalu menentukan musimnya: kemarau, hujan, atau sejuk." },
  { title: "Pilih acaramu", body: "Santai, kampus, atau formal. Aturan berpakaian tiap acara berbeda, jadi sarannya ikut berubah." },
  { title: "Pakai & berangkat", body: "Satu outfit lengkap beserta alasannya: bahan, potongan, dan kenapa cocok dengan cuaca hari ini." },
];

const DEMO = { city: "Malang", temp: 21, weather: "sejuk" as const, event: "kampus" as const };
const SUGGEST = ["Surabaya", "Malang", "Batu"];

// badge cuaca yang melayang di sekitar HP (posisi relatif terhadap pembungkus HP)
const BADGES = [
  { Icon: Sun, text: "Surabaya · 31°", sub: "Kemarau", pos: "-left-40 top-16", color: THEMES.kemarau.bg },
  { Icon: Rain, text: "Hujan lokal", sub: "Bawa jas hujan", pos: "-right-36 top-40", color: THEMES.hujan.bg },
  { Icon: Mountain, text: "Batu · 19°", sub: "Sejuk", pos: "-left-32 bottom-28", color: THEMES.sejuk.bg },
];

export default function HowItWorks({ gender, reduced }: { gender: GenderKind; reduced: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const theme = THEMES[DEMO.weather];
  const outfit = OUTFITS[gender][DEMO.weather][DEMO.event];

  useGSAP(() => {
    const q = gsap.utils.selector(root);
    const el = root.current!;
    let last = -1;
    const sync = (p: number) => {
      const i = Math.min(2, Math.floor(p * 3));
      el.style.setProperty("--step-p", String(Math.min(1, p * 3 - i)));
      if (i !== last) {
        last = i;
        setActive(i);
      }
    };
    const build = () =>
      gsap
        .timeline({ defaults: { ease: "power3.out", duration: 0.35 }, onUpdate() { sync(this.progress()); } })
        .set(q(".typed"), { text: "" })
        .set(q(".chip-label"), { color: "#ffffff" })
        // 1 — ketik kota, saran hilang, kartu cuaca muncul
        .to(q(".typed"), { text: DEMO.city, duration: 0.5, ease: "none" }, 0.05)
        .to(q(".suggest"), { autoAlpha: 0, y: -6, duration: 0.2 }, 0.45)
        .fromTo(q(".wx-card"), { autoAlpha: 0, y: 18, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1 }, 0.6)
        // 2 — pilih acara
        .fromTo(q(".demo-chip"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, stagger: 0.08 }, 1.05)
        .fromTo(q(".tap"), { autoAlpha: 0, scale: 1.6 }, { autoAlpha: 1, scale: 1, duration: 0.25 }, 1.45)
        .fromTo(q(".chip-on"), { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, ease: "back.out(2)" }, 1.55)
        .to(q(".chip-label"), { color: "#1d1a16", duration: 0.2 }, 1.55)
        .to(q(".tap"), { autoAlpha: 0, scale: 0.6, duration: 0.2 }, 1.75)
        // 3 — placeholder diganti outfit + alasan
        .to(q(".placeholder"), { autoAlpha: 0, scale: 0.95, duration: 0.25 }, 2)
        .fromTo(q(".demo-outfit"), { autoAlpha: 0, y: 50, rotateY: -60 }, { autoAlpha: 1, y: 0, rotateY: 0, duration: 0.5, ease: "expo.out" }, 2.05)
        .fromTo(q(".demo-reason"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0 }, 2.45)
        .to({}, { duration: 0.2 }, 2.8); // jeda di akhir supaya langkah 3 terbaca

    if (reduced) {
      build().progress(1);
      return;
    }
    // badge melayang pelan (dekorasi, tidak terikat scroll)
    gsap.utils.toArray<HTMLElement>(q(".float-badge")).forEach((b, i) =>
      gsap.to(b, { y: i % 2 ? 10 : -10, duration: 2.4 + i * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1 }),
    );
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top top", end: "+=1800", pin: true, scrub: 0.6 } }).add(build());
      // angka raksasa & lingkaran ikut bergeser sedikit (parallax)
      gsap.fromTo(q(".deco"), { yPercent: 6 }, { yPercent: -6, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "+=1800", scrub: true } });
    });
    mm.add("(max-width: 767px)", () => {
      const tl = build().pause();
      gsap.timeline({ scrollTrigger: { trigger: q(".phone")[0], start: "top 75%", once: true, onEnter: () => tl.duration(3.8).play() } });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [reduced, gender] });

  return (
    <section id="cara-kerja" ref={root} className="relative overflow-hidden [--step-p:0]">
      {/* dekorasi latar */}
      <div aria-hidden className="deco pointer-events-none absolute inset-0">
        <span className="absolute top-1/2 right-[3%] hidden -translate-y-1/2 font-display text-[26rem] leading-none font-bold tracking-[-0.06em] text-ink/[0.045] transition-opacity duration-500 md:block">
          0{active + 1}
        </span>
        <span
          className="absolute top-1/2 right-[14%] h-[560px] w-[560px] -translate-y-1/2 rounded-full opacity-70 blur-2xl"
          style={{ background: `radial-gradient(circle, color-mix(in srgb, ${theme.bg} 35%, transparent), transparent 65%)` }}
        />
        <span className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(180,80,26,0.12),transparent_65%)]" />
      </div>

      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-14 px-5 py-20 md:min-h-svh md:flex-row md:items-center md:gap-20 md:px-10 md:py-16">
        <div className="md:flex-1">
          <div className="flex items-center gap-3">
            <p className="eyebrow text-ink/55">Cara kerja</p>
            <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
              Langkah {active + 1}/3
            </span>
          </div>
          <h2 className="mt-3 max-w-[14ch] font-display text-[2.1rem] leading-[1.04] font-bold tracking-[-0.03em] sm:text-4xl md:text-6xl">
            Tiga langkah, satu outfit.
          </h2>

          <ol className="mt-9 space-y-2">
            {STEPS.map((s, i) => {
              const on = i === active;
              const done = i < active;
              return (
                <li
                  key={s.title}
                  aria-current={on ? "step" : undefined}
                  className={`relative overflow-hidden rounded-3xl px-5 py-4 transition-all duration-500 ${on ? "bg-white shadow-[0_24px_50px_-28px_rgba(29,26,22,0.45)]" : "bg-transparent"}`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-sm font-bold transition-colors duration-500 ${on ? "bg-ink text-white" : done ? "bg-ink/10 text-ink" : "border border-ink/15 text-ink/40"}`}
                    >
                      {done ? "✓" : i + 1}
                    </span>
                    <h3 className={`font-display text-2xl font-bold tracking-tight transition-colors duration-500 ${on ? "text-ink" : "text-ink/35"}`}>{s.title}</h3>
                  </div>
                  <div className={`grid transition-[grid-template-rows] duration-500 ${on ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <p className="overflow-hidden pl-13 text-[15px] leading-relaxed text-ink/65">
                      <span className="block pt-2">{s.body}</span>
                    </p>
                  </div>
                  {/* progres di dalam langkah aktif */}
                  {on && (
                    <span aria-hidden className="absolute inset-x-5 bottom-0 h-0.5 overflow-hidden rounded-full bg-ink/8">
                      <span className="block h-full origin-left bg-ink" style={{ transform: "scaleX(var(--step-p))" }} />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* mockup HP + badge melayang */}
        <div className="phone relative mx-auto shrink-0 [perspective:900px]">
          {BADGES.map(({ Icon, text, sub, pos, color }) => (
            <div
              key={text}
              aria-hidden
              className={`float-badge absolute z-10 hidden items-center gap-2.5 rounded-2xl bg-white py-2.5 pr-4 pl-2.5 shadow-[0_18px_40px_-20px_rgba(29,26,22,0.5)] lg:flex ${pos}`}
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl text-white" style={{ background: color }}>
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{text}</span>
                <span className="block text-[11px] text-ink/55">{sub}</span>
              </span>
            </div>
          ))}

          <div
            role="img"
            aria-label={`Contoh: ${DEMO.city}, ${DEMO.temp}°, acara ${EVENT_LABEL[DEMO.event]} menghasilkan ${outfit.name}`}
            className="relative h-[580px] w-[290px] rounded-[46px] bg-ink p-3 shadow-[0_50px_90px_-30px_rgba(29,26,22,0.55)] md:h-[620px] md:w-[310px]"
          >
            <div className="relative h-full w-full overflow-hidden rounded-[36px] text-white" style={{ background: theme.bg }}>
              <div aria-hidden className="absolute inset-0 bg-cover bg-center opacity-90" style={{ backgroundImage: "url(/bg/sejuk.webp)" }} />
              <div aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${theme.bg} 75%, transparent), color-mix(in srgb, ${theme.deep} 55%, transparent))` }} />
              <div aria-hidden className="absolute top-2.5 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-ink" />

              <div className="relative flex h-full flex-col px-4 pt-12 pb-4">
                <div className="flex items-center justify-between text-[13px] font-bold">
                  <span className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-white text-[8px] font-extrabold" style={{ color: theme.bg }}>WSI</span>
                    WhatShouldIWear
                  </span>
                  <span className="text-[10px] font-medium text-white/70">07.12</span>
                </div>

                <div className="mt-4 flex h-11 items-center gap-2 rounded-full bg-black/25 pr-1.5 pl-4 text-sm backdrop-blur">
                  <Pin className="h-4 w-4 shrink-0 text-white/80" />
                  <span className="typed font-medium" />
                  <span className="-ml-1.5 h-4 w-px animate-pulse bg-white" />
                  <span className="ml-auto grid h-8 w-8 place-items-center rounded-full bg-white text-ink">→</span>
                </div>

                <div className="relative mt-3 min-h-[72px]">
                  {/* saran kota sebelum mengetik */}
                  <div className="suggest absolute inset-x-0 top-0 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-white/70">Coba:</span>
                    {SUGGEST.map((c) => (
                      <span key={c} className="rounded-full border border-white/30 px-2.5 py-1">{c}</span>
                    ))}
                  </div>
                  <div className="wx-card invisible absolute inset-x-0 top-0 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/12 p-3 backdrop-blur-md">
                    <Mountain className="h-9 w-9" />
                    <div>
                      <p className="font-display text-2xl leading-none font-bold">{DEMO.temp}°</p>
                      <p className="mt-0.5 text-xs text-white/80">{DEMO.city} · {theme.label} · lembap 88%</p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex gap-1.5">
                  {EVENT_ORDER.map((e) => (
                    <span key={e} className="demo-chip invisible relative grid h-8 place-items-center rounded-full border border-white/35 px-3 text-xs">
                      {e === DEMO.event && (
                        <>
                          <span aria-hidden className="chip-on invisible absolute inset-0 rounded-full bg-white" />
                          <span aria-hidden className="tap invisible absolute inset-0 -m-2 rounded-full border-2 border-white/80" />
                        </>
                      )}
                      <span className={`relative ${e === DEMO.event ? "chip-label" : ""}`}>{EVENT_LABEL[e]}</span>
                    </span>
                  ))}
                </div>

                <div className="relative mt-3 min-h-0 flex-1">
                  {/* tempat outfit sebelum muncul */}
                  <div className="placeholder absolute inset-x-6 inset-y-2 grid place-items-center rounded-3xl border-2 border-dashed border-white/30 text-center text-[11px] text-white/70">
                    <span>
                      <span className="mx-auto mb-2 block h-8 w-8 rounded-full border-2 border-white/40" />
                      Outfit muncul di sini
                    </span>
                  </div>
                  <Image
                    src={`/outfits/${gender}-${DEMO.weather}-${DEMO.event}-sm.webp`}
                    decoding="async"
                    loading="eager"
                    alt=""
                    width={200}
                    height={470}
                    unoptimized
                    className="demo-outfit invisible absolute inset-x-0 top-1 bottom-1 mx-auto h-[calc(100%-8px)] w-auto object-contain drop-shadow-xl"
                  />
                </div>

                <div className="demo-reason invisible mt-2 rounded-2xl bg-white p-3 text-ink shadow-lg">
                  <p className="eyebrow text-ink/50">{theme.label} · {EVENT_LABEL[DEMO.event]}</p>
                  <p className="mt-0.5 font-display text-lg leading-tight font-bold">{outfit.name}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink/65">{outfit.reason}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
