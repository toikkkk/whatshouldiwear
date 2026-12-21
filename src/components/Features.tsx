"use client";
// Section Fitur bergaya "bento" warna-warni di panel gelap. Isi = fitur yang benar-benar sudah ada di aplikasi.
// Animasi: judul terungkap per kata mengikuti scroll, kartu masuk berurutan (pegas), kartu miring mengikuti kursor,
// bentuk dekorasi berputar mengikuti scroll.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Link from "next/link";
import { useRef } from "react";
import { Arrow } from "./Icons";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

type Feature = { title: string; body: string; href: string; cta: string; bg: string; fg: string; span: string; art: React.ReactNode; soon?: boolean };

const Hanger = () => (
  <svg viewBox="0 0 48 24" className="h-8 w-16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M24 10V7.5a3.2 3.2 0 1 0-3.2-3.2" />
    <path d="M24 10 3 22h42Z" />
  </svg>
);

const FEATURES: Feature[] = [
  {
    title: "Saran dari lemarimu",
    body: "Outfit disusun dari bajumu sendiri dan tampil semi-3D. Dipilih dari suhu asli, acara, bahan, sampai warna yang serasi.",
    href: "/saran", cta: "Lihat saran", bg: "#B4501A", fg: "#fff", span: "md:col-span-4 md:row-span-2",
    art: (
      // eslint-disable-next-line @next/next/no-img-element -- foto outfit statis
      <img src="/outfits/cewek-kemarau-santai-sm.webp" alt="" className="feat-art pointer-events-none absolute right-6 bottom-0 h-[78%] w-auto drop-shadow-[0_30px_30px_rgba(0,0,0,0.35)]" />
    ),
  },
  {
    title: "Atur outfit sendiri",
    body: "Ganti atasan, bawahan, luaran, atau sepatu. Kami beri tahu kalau terlalu gerah atau kurang pas acaranya.",
    href: "/saran/atur", cta: "Coba atur", bg: "#FFD29E", fg: "#1d1a16", span: "md:col-span-2",
    art: (
      <div className="feat-art absolute top-6 right-6 flex gap-1.5" aria-hidden>
        {["#1d1a16", "#B4501A", "#fff"].map((c) => <span key={c} className="h-6 w-6 rounded-full border-2 border-[#1d1a16]" style={{ background: c }} />)}
      </div>
    ),
  },
  {
    title: "Lemari 3D",
    body: "Bajumu tergantung di rel; yang dipilih berputar menghadap depan, lengkap dengan detail & skor hangat.",
    href: "/lemari", cta: "Buka lemari", bg: "#2C5868", fg: "#fff", span: "md:col-span-2",
    art: <div className="feat-art absolute top-6 right-6 text-[#BFE3EE]"><Hanger /></div>,
  },
  {
    title: "Latar terpotong otomatis",
    body: "Foto bajumu, latarnya langsung dipotong di browser. Ada panduan memotret supaya hasilnya rapi.",
    href: "/lemari/tambah", cta: "Tambah baju", bg: "#DCE8C8", fg: "#1d1a16", span: "md:col-span-2",
    art: <span className="feat-art absolute top-6 right-6 grid h-10 w-10 place-items-center rounded-xl border-2 border-dashed border-[#384836] text-lg" aria-hidden>✂</span>,
  },
  {
    title: "Cuaca live",
    body: "Ketik kotamu: suhu & kondisi saat ini dari Open-Meteo menentukan kemarau, hujan, atau sejuk.",
    href: "#top", cta: "Cek kotamu", bg: "#BFE3EE", fg: "#1d1a16", span: "md:col-span-4",
    art: <span className="feat-art absolute top-5 right-6 font-display text-4xl font-bold text-[#1A3742]" aria-hidden>27°</span>,
  },
  {
    title: "Alasan di tiap saran",
    body: "“27°C masih gerah, jadi tanpa jaket tebal; bawa payung saja.” Setiap saran menjelaskan kenapa.",
    href: "/saran", cta: "Lihat contohnya", bg: "#F2C230", fg: "#1d1a16", span: "md:col-span-3",
    art: <span className="feat-art absolute top-5 right-6 font-display text-5xl leading-none font-bold" aria-hidden>“</span>,
  },
  {
    title: "Pengingat malam",
    body: "Notifikasi prakiraan besok pagi supaya outfit siap sebelum tidur.",
    href: "#fitur", cta: "Segera hadir", bg: "transparent", fg: "#fff", span: "md:col-span-3", soon: true,
    art: <span className="feat-art absolute top-6 right-6 text-2xl" aria-hidden>☾</span>,
  },
];

export default function Features({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (reduced) return;
    // judul: kata-kata terang satu per satu mengikuti scroll
    const split = SplitText.create(".feat-title", { type: "words" });
    gsap.fromTo(split.words, { opacity: 0.15 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".feat-title", start: "top 85%", end: "bottom 45%", scrub: 0.6 } });
    // kartu masuk berurutan dengan pegas
    ScrollTrigger.batch(".feat-card", {
      start: "top 88%",
      once: true,
      onEnter: (els) => gsap.fromTo(els, { y: 90, rotate: 4, scale: 0.92, autoAlpha: 0 }, { y: 0, rotate: 0, scale: 1, autoAlpha: 1, duration: 1.1, ease: "elastic.out(1,0.75)", stagger: 0.09 }),
    });
    // bentuk dekorasi berputar & bergeser mengikuti scroll
    gsap.to(".feat-spin", { rotate: 360, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 1 } });
    gsap.to(".feat-drift", { yPercent: -60, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 1 } });
    return () => split.revert();
  }, { scope: root, dependencies: [reduced] });

  // kartu miring mengikuti kursor; gambar di dalamnya bergeser lebih jauh (kedalaman)
  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(el, { rotationY: x * 8, rotationX: -y * 8, duration: 0.5, ease: "power3.out", transformPerspective: 900 });
    gsap.to(el.querySelector(".feat-art"), { x: x * 18, y: y * 18, duration: 0.5, ease: "power3.out" });
  };
  const untilt = (e: React.PointerEvent<HTMLElement>) => {
    gsap.to(e.currentTarget, { rotationY: 0, rotationX: 0, duration: 0.9, ease: "elastic.out(1,0.5)" });
    gsap.to(e.currentTarget.querySelector(".feat-art"), { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1,0.5)" });
  };

  return (
    <section id="fitur" ref={root} className="relative px-2.5 py-10 sm:px-4 md:py-16">
      <div className="relative overflow-hidden rounded-[32px] bg-[#0f0e0d] px-5 py-16 text-white md:px-12 md:py-24">
        {/* dekorasi */}
        <svg aria-hidden viewBox="0 0 100 100" className="feat-spin pointer-events-none absolute -top-10 -right-10 h-56 w-56 text-[#B4501A]/40 md:h-80 md:w-80">
          <path d="M50 5 61 39 95 50 61 61 50 95 39 61 5 50 39 39Z" fill="currentColor" />
        </svg>
        <span aria-hidden className="feat-drift pointer-events-none absolute bottom-10 -left-16 h-48 w-48 rounded-full border-[18px] border-[#566B52]/40" />

        <div className="relative mx-auto max-w-[1400px]">
          <p className="eyebrow text-[#FFD29E]">Fitur</p>
          <h2 className="feat-title mt-4 max-w-[18ch] font-display text-[2.4rem] leading-[1.02] font-bold tracking-[-0.035em] sm:text-6xl md:text-[5.2rem]">
            Semua yang kamu perlu untuk pagi yang buru-buru.
          </h2>

          <div className="mt-14 grid gap-3 md:auto-rows-[260px] md:grid-cols-6 md:gap-4">
            {FEATURES.map((f) => {
              const cls = `feat-card group relative flex min-h-[240px] flex-col justify-end overflow-hidden rounded-[28px] p-6 will-change-transform md:p-8 ${f.span} ${f.soon ? "border-2 border-dashed border-white/20" : ""}`;
              const inner = (
                <>
                  {f.art}
                  <div className="relative max-w-[34ch]">
                    <h3 className="font-display text-2xl leading-tight font-bold tracking-tight md:text-[1.75rem]">{f.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed opacity-80">{f.body}</p>
                    <span
                      className={`mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-transform ${f.soon ? "border border-white/30" : "group-hover:translate-x-1"}`}
                      style={f.soon ? undefined : { background: f.fg, color: f.bg }}
                    >
                      {f.cta} {!f.soon && <Arrow className="h-4 w-4" />}
                    </span>
                  </div>
                </>
              );
              const style = { background: f.bg, color: f.fg };
              return f.soon ? (
                <div key={f.title} className={cls} style={style} onPointerMove={tilt} onPointerLeave={untilt}>{inner}</div>
              ) : (
                <Link key={f.title} href={f.href} className={cls} style={style} onPointerMove={tilt} onPointerLeave={untilt}>{inner}</Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
