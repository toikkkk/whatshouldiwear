"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Image from "next/image";
import { useRef } from "react";
import { OUTFITS } from "@/lib/outfits";
import { EVENT_LABEL, EVENT_ORDER, GENDER_LABEL, THEMES, WEATHER_ORDER, type GenderKind, type WeatherKind } from "@/lib/weather";
import HowItWorks from "./HowItWorks";
import SheetDecor from "./SheetDecor";
import { Arrow, Mountain, Rain, Sun, WEATHER_ICON } from "./Icons";

const FEATURES = [
  { title: "Saran sesuai cuaca", body: "Kemarau, hujan, dan udara sejuk × tiga jenis acara, langsung dari data cuaca saat ini.", ready: true },
  { title: "Alasan di tiap saran", body: "Setiap outfit menjelaskan bahan dan potongannya, bukan sekadar gambar.", ready: true },
  { title: "Lemari digital", body: "Catat pakaianmu sendiri supaya saran hanya memakai baju yang kamu punya.", ready: false },
  { title: "Pengingat malam", body: "Notifikasi prakiraan besok pagi supaya outfit siap sebelum tidur.", ready: false },
];

const WRAP = "reveal-group mx-auto max-w-[1400px] px-5 py-20 md:px-10 md:py-28";
const H2 = "font-display text-[2.1rem] leading-[1.04] font-bold tracking-[-0.03em] sm:text-4xl md:text-6xl";
const CARD = "rounded-3xl border border-ink/8 bg-white";

export default function Sections({ weather, gender, reduced, onPick }: { weather: WeatherKind; gender: GenderKind; reduced: boolean; onPick: (w: WeatherKind) => void }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (reduced) return;
    gsap.utils.toArray<HTMLElement>(".reveal-group").forEach((group) => {
      gsap.from(group.querySelectorAll(".reveal"), {
        y: 40,
        autoAlpha: 0,
        duration: 1,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: group, start: "top 78%" },
      });
    });
  }, { scope: root, dependencies: [reduced] });

  return (
    // satu "lembar" netral yang naik menutupi hero (efek tumpuk diatur di Landing.tsx)
    <div id="sheet" ref={root} className="paper-bg relative z-10 rounded-t-[32px] text-ink shadow-[0_-24px_60px_rgba(0,0,0,0.28)]">
      <SheetDecor />
      <div aria-hidden className="relative mx-auto h-1.5 w-12 translate-y-3 rounded-full bg-ink/15" />

      <HowItWorks gender={gender} reduced={reduced} />

      {/* pita berjalan: musim & acara */}
      <div aria-hidden className="relative z-10 -mx-4 -rotate-2 overflow-hidden bg-ink py-5 text-paper shadow-[0_20px_40px_-20px_rgba(29,26,22,0.6)]">
        <div className="marquee flex w-max items-center gap-10 pr-10 font-display text-4xl font-bold tracking-tight md:text-6xl">
          {[0, 1].map((k) => (
            <span key={k} className="flex items-center gap-10">
              {[["Kemarau", Sun], ["Hujan", Rain], ["Sejuk", Mountain], ["Santai", null], ["Kampus", null], ["Formal", null]].map(([t, I]) => {
                const Icon = I as typeof Sun | null;
                return (
                  <span key={t as string} className="flex items-center gap-10">
                    {t as string}
                    {Icon ? <Icon className="h-9 w-9 text-wx-soft md:h-12 md:w-12" /> : <span className="h-3 w-3 rounded-full bg-wx-soft" />}
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      </div>

      <section id="suasana" className={`relative ${WRAP}`}>
        <span aria-hidden className="outline-word pointer-events-none absolute top-6 right-0 hidden font-display text-[13rem] leading-none font-bold tracking-[-0.05em] select-none md:block">MUSIM</span>
        <p className="reveal eyebrow text-ink/55">Musim di Indonesia · {GENDER_LABEL[gender]}</p>
        <h2 className={`reveal mt-3 max-w-[22ch] ${H2}`}>Kemarau, hujan, atau sejuk — lemarimu ikut.</h2>
        {/* HP: geser horizontal; layar lebar: 3 kolom */}
        <div className="-mx-5 mt-12 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
          {WEATHER_ORDER.map((w) => {
            const t = THEMES[w];
            const I = WEATHER_ICON[w];
            return (
              <article key={w} className={`reveal flex w-[78vw] max-w-[360px] shrink-0 snap-start flex-col overflow-hidden md:w-auto md:max-w-none ${CARD}`}>
                <div className="relative h-56 bg-[#EEE9E1] md:h-64">
                  <Image
                    src={`/outfits/${gender}-${w}-kampus-sm.webp`}
                    decoding="async"
                    loading="eager"
                    alt={`Outfit kampus untuk musim ${t.label.toLowerCase()}`}
                    width={240}
                    height={560}
                    unoptimized
                    className="absolute inset-x-0 bottom-0 mx-auto h-[92%] w-auto object-contain drop-shadow-lg"
                  />
                  <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold">
                    <span style={{ color: t.bg }}><I className="h-4 w-4" /></span>
                    {t.label}
                  </span>
                  {w === weather && <span className="absolute top-4 right-4 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">Sedang aktif</span>}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-2xl leading-tight font-bold tracking-tight">
                    {t.headline[0]} {t.headline[1]}
                  </h3>
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {EVENT_ORDER.map((e) => (
                      <li key={e} className="flex justify-between gap-3 border-b border-ink/8 pb-1.5 last:border-0">
                        <span className="text-ink/55">{EVENT_LABEL[e]}</span>
                        <span className="text-right font-medium">{OUTFITS[gender][w][e].name}</span>
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => onPick(w)} className="mt-6 inline-flex h-11 items-center gap-2 self-start rounded-full bg-ink px-5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                    Lihat di atas <Arrow className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="fitur" className={`relative ${WRAP}`}>
        <span aria-hidden className="outline-word pointer-events-none absolute top-6 right-0 hidden font-display text-[13rem] leading-none font-bold tracking-[-0.05em] select-none md:block">FITUR</span>
        <p className="reveal eyebrow text-ink/55">Fitur</p>
        <h2 className={`reveal mt-3 max-w-[20ch] ${H2}`}>Dibuat untuk pagi yang buru-buru.</h2>
        <div className="mt-12 grid gap-3 sm:grid-cols-2 md:gap-4">
          {FEATURES.map((f) => (
            <div key={f.title} className={`reveal p-6 md:p-7 ${CARD}`}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-semibold">{f.title}</h3>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${f.ready ? "bg-ink text-white" : "border border-ink/20 text-ink/60"}`}>
                  {f.ready ? "Tersedia" : "Segera hadir"}
                </span>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/65">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="reveal-group relative px-2.5 pb-2.5 sm:px-4 sm:pb-4">
        <div className="reveal flex flex-col items-start justify-between gap-8 rounded-[28px] bg-ink px-7 py-14 text-white md:flex-row md:items-end md:px-14 md:py-20">
          <h2 className={`max-w-[16ch] ${H2}`}>Besok pakai apa? Cek dulu.</h2>
          <a href="#top" onClick={() => setTimeout(() => document.getElementById("city")?.focus({ preventScroll: true }), 500)} className="btn-light">
            Cek outfit sekarang <Arrow className="h-4 w-4" />
          </a>
        </div>
        <footer className="flex flex-col justify-between gap-2 px-3 py-6 text-xs text-ink/55 sm:flex-row">
          <p>WhatShouldIWear · Final Project Perancangan Interaksi, Telkom University Surabaya</p>
          <p>Data cuaca: Open-Meteo.com</p>
        </footer>
      </section>
    </div>
  );
}
