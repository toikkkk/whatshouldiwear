"use client";
// Halaman masuk/daftar: satu kartu form besar di tengah dengan animasi GSAP interaktif
// (kartu miring mengikuti kursor, tab bergeser, judul per huruf, tombol magnetik, getar saat salah).
// Akun lewat Better Auth (email + kata sandi, Neon).
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";

gsap.registerPlugin(useGSAP, SplitText);

type Mode = "masuk" | "daftar";
type Errors = Partial<Record<"name" | "email" | "password" | "agree", string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COPY: Record<Mode, { title: string; sub: string; cta: string }> = {
  masuk: { title: "Selamat datang lagi", sub: "Masuk untuk melihat saran outfit dari bajumu sendiri.", cta: "Masuk" },
  daftar: { title: "Buat lemari digitalmu", sub: "Foto bajumu sekali, dapat saran outfit setiap hari.", cta: "Buat akun" },
};

function validate(mode: Mode, f: { name: string; email: string; password: string; agree: boolean }): Errors {
  const e: Errors = {};
  if (mode === "daftar" && f.name.trim().length < 2) e.name = "Isi nama kamu (minimal 2 huruf).";
  if (!EMAIL.test(f.email.trim())) e.email = "Format email belum benar, contoh: nama@mail.com.";
  if (f.password.length < 8) e.password = "Kata sandi minimal 8 karakter.";
  if (mode === "daftar" && !f.agree) e.agree = "Centang dulu persetujuannya, ya.";
  return e;
}

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function AuthForm() {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const glare = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const tabs = useRef<Record<Mode, HTMLButtonElement | null>>({ masuk: null, daftar: null });
  const title = useRef<HTMLHeadingElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<Mode>("masuk");
  const [form, setForm] = useState({ name: "", email: "", password: "", agree: false });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const router = useRouter();
  // hanya path internal, supaya ?next= tidak bisa dipakai mengalihkan ke situs lain
  const nextParam = useSearchParams().get("next");
  const next = nextParam && /^\/(?!\/)/.test(nextParam) ? nextParam : "/saran";

  // pembuka + interaksi kursor (kartu miring, kilau, bentuk latar berparalaks)
  useGSAP(() => {
    if (reduce()) return;
    gsap.timeline({ defaults: { ease: "expo.out" } })
      .from(card.current, { y: 60, scale: 0.94, autoAlpha: 0, duration: 1.2 })
      .from(".auth-item", { y: 18, autoAlpha: 0, duration: 0.7, stagger: 0.05 }, "-=0.85");
    gsap.to(".auth-blob", { y: "+=30", x: "-=20", duration: 6, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 1.2 });

    const rx = gsap.quickTo(card.current, "rotationX", { duration: 0.8, ease: "power3" });
    const ry = gsap.quickTo(card.current, "rotationY", { duration: 0.8, ease: "power3" });
    const blobs = gsap.utils.toArray<HTMLElement>(".auth-blob").map((b, i) => ({
      x: gsap.quickTo(b, "xPercent", { duration: 1.6, ease: "power3" }),
      y: gsap.quickTo(b, "yPercent", { duration: 1.6, ease: "power3" }),
      k: (i + 1) * 6,
    }));
    const move = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      rx(-ny * 7);
      ry(nx * 9);
      blobs.forEach((b) => {
        b.x(nx * b.k);
        b.y(ny * b.k);
      });
      const r = card.current!.getBoundingClientRect();
      glare.current?.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
      glare.current?.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, { scope: root });

  // tab: pil bergeser ke tab aktif (pegas); judul berganti per huruf; field baru muncul halus
  const firstMode = useRef(true);
  useGSAP(() => {
    const t = tabs.current[mode];
    if (!t || !pill.current) return;
    const instant = firstMode.current || reduce();
    gsap.to(pill.current, { x: t.offsetLeft - 4, width: t.offsetWidth, duration: instant ? 0 : 0.7, ease: "elastic.out(1,0.75)" });
    if (instant) {
      firstMode.current = false;
      return;
    }
    const split = SplitText.create(title.current, { type: "words,chars", mask: "words" }); // per kata dulu: kata tidak terpotong di tengah
    gsap.from(split.chars, { yPercent: 110, duration: 0.6, ease: "expo.out", stagger: 0.018 });
    gsap.from(".auth-sub", { y: 10, autoAlpha: 0, duration: 0.5, ease: "power3.out" });
    gsap.from(".auth-extra", { height: 0, autoAlpha: 0, duration: 0.55, ease: "power3.out", clearProps: "height" });
    return () => split.revert();
  }, { scope: root, dependencies: [mode] });

  // field yang salah bergetar
  const shake = (target: string | Element) => {
    if (!reduce()) gsap.fromTo(target, { x: -10 }, { x: 0, duration: 0.6, ease: "elastic.out(1,0.3)" });
  };

  // tombol magnetik
  const magnet = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduce()) return;
    const r = e.currentTarget.getBoundingClientRect();
    gsap.to(e.currentTarget, { x: (e.clientX - r.left - r.width / 2) * 0.12, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.4, ease: "power3.out" });
    gsap.to(".auth-arrow", { x: 4, duration: 0.3 });
  };
  const unmagnet = (e: React.PointerEvent<HTMLButtonElement>) => {
    gsap.to(e.currentTarget, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1,0.4)" });
    gsap.to(".auth-arrow", { x: 0, duration: 0.3 });
  };

  const set = (k: "name" | "email" | "password") => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
    setServerError("");
  };
  const switchMode = (m: Mode) => {
    if (m === mode) return;
    setMode(m);
    setErrors({});
    setServerError("");
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = validate(mode, form);
    setErrors(er);
    const bad = Object.keys(er);
    if (bad.length) {
      shake(bad.map((k) => `[data-field="${k}"]`).join(","));
      return;
    }
    setBusy(true);
    setServerError("");
    const email = form.email.trim();
    const res =
      mode === "daftar"
        ? await authClient.signUp.email({ name: form.name.trim(), email, password: form.password })
        : await authClient.signIn.email({ email, password: form.password });
    if (res.error) {
      setBusy(false);
      const code = res.error.code ?? "";
      setServerError(
        /USER_ALREADY_EXISTS/.test(code)
          ? "Email ini sudah terdaftar. Coba masuk."
          : /INVALID_EMAIL_OR_PASSWORD|INVALID_PASSWORD|USER_NOT_FOUND/.test(code)
            ? "Email atau kata sandi salah."
            : "Belum bisa terhubung ke server. Coba lagi sebentar.",
      );
      if (card.current) shake(card.current);
      return;
    }
    setDone(true);
    if (!reduce()) gsap.fromTo(btn.current, { scale: 0.94 }, { scale: 1, duration: 0.6, ease: "elastic.out(1,0.5)" });
    setTimeout(() => {
      // replace: halaman login tidak tersisa di riwayat, jadi "kembali" tidak membuka form login lagi
      router.replace(next);
      router.refresh();
    }, reduce() ? 0 : 450);
  };

  const input =
    "h-12 w-full rounded-xl border border-ink/12 bg-[#faf9f7] px-4 text-[15px] outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink/35 focus:border-ink/70 focus:bg-white focus:shadow-[0_0_0_4px_rgba(29,26,22,0.07)] aria-[invalid=true]:border-red-600";
  const err = (id: string, msg?: string) => msg && <p id={id} className="mt-2 text-[13px] text-red-700">{msg}</p>;
  const label = "mb-1.5 block text-[13px] font-medium text-ink/75";
  const copy = COPY[mode];

  return (
    <main ref={root} className="paper-bg relative grid min-h-svh place-items-center overflow-hidden px-4 py-16 text-ink">
      {/* bentuk warna musim di latar: melayang pelan & berparalaks mengikuti kursor */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="auth-blob absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-[#B4501A]/25 blur-3xl" />
        <div className="auth-blob absolute top-1/3 -right-32 h-[480px] w-[480px] rounded-full bg-[#2C5868]/20 blur-3xl" />
        <div className="auth-blob absolute -bottom-32 left-1/4 h-[380px] w-[380px] rounded-full bg-[#566B52]/22 blur-3xl" />
      </div>

      <Link href="/" className="auth-item absolute top-5 left-5 flex items-center gap-2.5 font-display text-lg font-bold tracking-tight md:top-8 md:left-10">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-[11px] font-extrabold text-white">WSI</span>
        <span className="hidden sm:inline">WhatShouldIWear</span>
      </Link>

      <div className="w-full max-w-[480px] [perspective:1200px]">
        <div
          ref={card}
          className="relative overflow-hidden rounded-[30px] bg-white px-6 py-9 shadow-[0_50px_100px_-50px_rgba(29,26,22,0.55)] [transform-style:preserve-3d] sm:px-10 sm:py-11"
        >
          {/* kilau lembut mengikuti kursor */}
          <div
            ref={glare}
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(600px circle at var(--gx,50%) var(--gy,0%), rgba(180,80,26,0.07), transparent 45%)" }}
          />

          <div className="relative">
            <div className="auth-item relative inline-flex rounded-full bg-[#f1efec] p-1 text-sm font-semibold" role="tablist" aria-label="Masuk atau daftar">
              <span ref={pill} aria-hidden className="absolute top-1 bottom-1 left-1 w-0 rounded-full bg-ink" />
              {(["masuk", "daftar"] as Mode[]).map((m) => (
                <button
                  key={m}
                  ref={(el) => {
                    tabs.current[m] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`relative z-10 rounded-full px-6 py-2 transition-colors duration-300 ${mode === m ? "text-white" : "text-ink/60 hover:text-ink"}`}
                >
                  {m === "masuk" ? "Masuk" : "Daftar"}
                </button>
              ))}
            </div>

            <h1 key={mode} ref={title} className="auth-item mt-7 font-display text-[2rem] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[2.5rem]">
              {copy.title}
            </h1>
            <p key={`s-${mode}`} className="auth-item auth-sub mt-2 text-[15px] text-ink/60">{copy.sub}</p>

            <form className="mt-7 grid gap-4" onSubmit={submit} noValidate>
              {mode === "daftar" && (
                <div className="auth-extra overflow-hidden" data-field="name">
                  <label htmlFor="name" className={label}>Nama</label>
                  <input id="name" autoComplete="name" placeholder="Nama panggilanmu" value={form.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-err" : undefined} className={input} />
                  {err("name-err", errors.name)}
                </div>
              )}
              <div className="auth-item" data-field="email">
                <label htmlFor="email" className={label}>Email</label>
                <input id="email" type="email" inputMode="email" autoComplete="email" placeholder="nama@mail.com" value={form.email} onChange={set("email")} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-err" : undefined} className={input} />
                {err("email-err", errors.email)}
              </div>
              <div className="auth-item" data-field="password">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="password" className={label}>Kata sandi</label>
                  {mode === "masuk" && <span className="text-[13px] text-ink/40" title="Segera hadir">Lupa kata sandi?</span>}
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPw ? "text" : "password"}
                    autoComplete={mode === "masuk" ? "current-password" : "new-password"}
                    placeholder={mode === "daftar" ? "Minimal 8 karakter" : "••••••••"}
                    value={form.password}
                    onChange={set("password")}
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? "pw-err" : undefined}
                    className={`${input} pr-24`}
                  />
                  <button type="button" onClick={() => setShowPw((v) => !v)} aria-pressed={showPw} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-3 py-1.5 text-xs font-semibold text-ink/60 hover:bg-[#f1efec] hover:text-ink">
                    {showPw ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
                {err("pw-err", errors.password)}
              </div>

              {mode === "daftar" && (
                <div className="auth-extra overflow-hidden" data-field="agree">
                  <label className="flex items-start gap-2.5 text-[13px] text-ink/65">
                    <input
                      type="checkbox"
                      checked={form.agree}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, agree: e.target.checked }));
                        setErrors((er) => ({ ...er, agree: undefined }));
                      }}
                      aria-invalid={!!errors.agree}
                      className="mt-0.5 h-4 w-4 accent-[#1d1a16]"
                    />
                    <span>Saya setuju dengan syarat & kebijakan privasi WhatShouldIWear.</span>
                  </label>
                  {err("agree-err", errors.agree)}
                </div>
              )}

              {serverError && (
                <p role="alert" className="rounded-2xl bg-red-50 px-5 py-3.5 text-sm leading-relaxed text-red-700">{serverError}</p>
              )}

              <button
                ref={btn}
                type="submit"
                disabled={busy}
                onPointerMove={magnet}
                onPointerLeave={unmagnet}
                className={`auth-item mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-white transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-wait ${done ? "bg-[#3f7a3a]" : "bg-ink"}`}
              >
                {done ? "✓ Berhasil" : busy ? "Sebentar…" : copy.cta}
                {!busy && !done && <span className="auth-arrow" aria-hidden>→</span>}
              </button>
            </form>

            <p className="auth-item mt-7 text-center text-[13px] text-ink/55">
              {mode === "masuk" ? "Belum punya akun? " : "Sudah punya akun? "}
              <button type="button" onClick={() => switchMode(mode === "masuk" ? "daftar" : "masuk")} className="font-semibold text-ink underline underline-offset-4">
                {mode === "masuk" ? "Daftar gratis" : "Masuk"}
              </button>
              <span className="mx-2 text-ink/25">·</span>
              <Link href="/" className="hover:text-ink">Beranda</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
