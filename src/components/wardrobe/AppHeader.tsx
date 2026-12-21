"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

/** Header halaman aplikasi (setelah login): logo, nama user, keluar. */
export default function AppHeader({ name }: { name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pt-6 md:px-10">
      <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-wx text-[11px] font-extrabold text-white">WSI</span>
        <span className="hidden sm:inline">WhatShouldIWear</span>
      </Link>
      <div className="flex items-center gap-3 text-sm">
        <span className="hidden text-ink/60 sm:inline">Hai, {name.split(" ")[0]}</span>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await authClient.signOut();
            router.push("/");
            router.refresh();
          }}
          className="h-9 rounded-full border border-ink/15 px-4 font-semibold hover:bg-white disabled:opacity-60"
        >
          Keluar
        </button>
      </div>
    </header>
  );
}
