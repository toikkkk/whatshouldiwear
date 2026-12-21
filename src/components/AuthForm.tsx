"use client";
// Halaman masuk/daftar: satu kartu putih sederhana di tengah. Akun lewat Better Auth (email + kata sandi, Neon).
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";

gsap.registerPlugin(useGSAP);

type Mode = "masuk" | "daftar";
type Errors = Partial<Record<"name" | "email" | "password" | "agree", string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(mode: Mode, f: { name: string; email: string; password: string; agree: boolean }): Errors {
  const e: Errors = {};
  if (mode === "daftar" && f.name.trim().length < 2) e.name = "Isi nama kamu (minimal 2 huruf).";
  if (!EMAIL.test(f.email.trim())) e.email = "Format email belum benar, contoh: nama@mail.com.";
  if (f.password.length < 8) e.password = "Kata sandi minimal 8 karakter.";
  if (mode === "daftar" && !f.agree) e.agree = "Centang dulu persetujuannya, ya.";
  return e;
}

export default function AuthForm() {
  const root = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>("masuk");
  const [form, setForm] = useState({ name: "", email: "", password: "", agree: false });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  const router = useRouter();
  // hanya path internal, supaya ?next= tidak bisa dipakai mengalihkan ke situs lain
  const nextParam = useSearchParams().get("next");
  const next = nextParam && /^\/(?!\/)/.test(nextParam) ? nextParam : "/lemari";

  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.timeline({ defaults: { ease: "expo.out" } })
      .from(".auth-card", { y: 40, autoAlpha: 0, duration: 1 })
      .from(".auth-item", { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.05 }, "-=0.6");
  }, { scope: root });

  const set = (k: "name" | "email" | "password") => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
    setServerError("");
  };
  const switchMode = (m: Mode) => {
    setMode(m);
    setErrors({});
    setServerError("");
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = validate(mode, form);
    setErrors(er);
    if (Object.keys(er).length) return;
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
      return;
    }
    router.push(next);
    router.refresh();
  };

  const input = "h-12 w-full rounded-lg border border-ink/12 bg-white px-4 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-wx";
  const err = (id: string, msg?: string) => msg && <p id={id} className="mt-1 text-xs text-red-700">{msg}</p>;

  return (
    <main ref={root} className="relative grid min-h-svh place-items-center overflow-hidden bg-[#EEECE8] px-4 py-12">
      {/* bentuk blob lembut di latar */}
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1440 900">
        <path fill="#F6F4F1" d="M-80 120C120 20 300 160 420 300s-20 330-210 360S-140 560-160 420-280 220-80 120Z" />
        <path fill="#F6F4F1" d="M1180 -60c170 40 300 200 260 380s-240 240-400 170-240-260-170-400 140-190 310-150Z" />
        <path fill="#F3F0EC" d="M900 700c120-60 300-40 380 60s20 220-140 240-360-40-380-130 20-110 140-170Z" />
        <circle cx="720" cy="860" r="14" fill="#E2DED8" />
      </svg>

      <div className="auth-card relative w-full max-w-md rounded-[28px] bg-white shadow-[0_40px_80px_-40px_rgba(29,26,22,0.35)]">
          {/* form */}
          <section className="px-6 py-10 sm:px-10">
            <Link href="/" className="auth-item mb-8 inline-grid h-10 w-10 place-items-center rounded-xl bg-wx text-[11px] font-extrabold text-white" aria-label="Beranda WhatShouldIWear">WSI</Link>
            <p className="auth-item font-display text-2xl leading-tight font-bold text-wx">
              {mode === "masuk" ? "Selamat datang di" : "Bergabung dengan"}
            </p>
            <h1 className="auth-item font-display text-4xl leading-tight font-bold tracking-[-0.03em] text-wx">
              <span className="text-ink">WhatShould</span>IWear
            </h1>

            <form className="mt-8 space-y-3" onSubmit={submit} noValidate>
              {mode === "daftar" && (
                <div className="auth-item">
                  <label htmlFor="name" className="sr-only">Nama</label>
                  <input id="name" autoComplete="name" placeholder="Nama kamu" value={form.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-err" : undefined} className={input} />
                  {err("name-err", errors.name)}
                </div>
              )}
              <div className="auth-item">
                <label htmlFor="email" className="sr-only">Email</label>
                <input id="email" type="email" inputMode="email" autoComplete="email" placeholder="Email kamu" value={form.email} onChange={set("email")} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-err" : undefined} className={input} />
                {err("email-err", errors.email)}
              </div>
              <div className="auth-item">
                <label htmlFor="password" className="sr-only">Kata sandi</label>
                <input id="password" type="password" autoComplete={mode === "masuk" ? "current-password" : "new-password"} placeholder="Kata sandi" value={form.password} onChange={set("password")} aria-invalid={!!errors.password} aria-describedby={errors.password ? "pw-err" : undefined} className={input} />
                {err("pw-err", errors.password)}
              </div>

              {mode === "daftar" && (
                <div className="auth-item pt-1">
                  <label className="flex items-start gap-2.5 text-xs text-ink/65">
                    <input
                      type="checkbox"
                      checked={form.agree}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, agree: e.target.checked }));
                        setErrors((er) => ({ ...er, agree: undefined }));
                      }}
                      aria-invalid={!!errors.agree}
                      className="mt-0.5 h-4 w-4 accent-[var(--wx-bg)]"
                    />
                    <span>Saya setuju dengan syarat & kebijakan privasi WhatShouldIWear.</span>
                  </label>
                  {err("agree-err", errors.agree)}
                </div>
              )}

              <div className="auth-item flex items-center gap-6 pt-4">
                <button type="submit" disabled={busy} className="h-11 rounded-lg bg-wx px-7 disabled:opacity-60 text-sm font-bold tracking-wide text-white uppercase shadow-[0_12px_24px_-10px_var(--wx-bg)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wx">
                  {busy ? "Sebentar…" : mode === "masuk" ? "Masuk" : "Daftar"}
                </button>
                {mode === "masuk" && <span className="text-xs text-ink/50" title="Segera hadir">Lupa kata sandi?</span>}
              </div>

              {serverError && (
                <p role="alert" className="rounded-lg bg-[#F4F2EE] px-4 py-3 text-xs leading-relaxed text-red-700">
                  {serverError}
                </p>
              )}
            </form>

            <p className="auth-item mt-8 text-xs text-ink/60">
              <button type="button" onClick={() => switchMode(mode === "masuk" ? "daftar" : "masuk")} className="font-semibold text-ink hover:text-wx">
                {mode === "masuk" ? "Buat akun WhatShouldIWear" : "Sudah punya akun? Masuk"}
              </button>
              <span className="mx-2 text-ink/25">·</span>
              <Link href="/" className="hover:text-wx">Kembali ke beranda</Link>
            </p>
          </section>
      </div>
    </main>
  );
}
