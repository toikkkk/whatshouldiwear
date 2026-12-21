"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import AppNav from "./AppNav";

/** Header halaman aplikasi (setelah login): logo, nama user, keluar. `light` = teks putih di atas banner. */
export default function AppHeader({ name, light = false }: { name: string; light?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <header className={`flex items-center justify-between gap-4 ${light ? "text-white" : "mx-auto max-w-6xl px-5 pt-6 md:px-10"}`}>
      <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
        <span className={`grid h-8 w-8 place-items-center rounded-lg text-[11px] font-extrabold ${light ? "bg-white/90 text-ink" : "bg-wx text-white"}`}>WSI</span>
        <span className="hidden sm:inline">WhatShouldIWear</span>
      </Link>
      {light && <AppNav />}
      <div className="flex items-center gap-3 text-sm">
        <span className={`hidden sm:inline ${light ? "text-white/80" : "text-ink/60"}`}>Hai, {name.split(" ")[0]}</span>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await authClient.signOut();
            router.push("/");
            router.refresh();
          }}
          className={`h-9 rounded-full border px-4 font-semibold disabled:opacity-60 ${light ? "border-white/40 hover:bg-white/15" : "border-ink/15 hover:bg-white"}`}
        >
          Keluar
        </button>
      </div>
    </header>
  );
}
