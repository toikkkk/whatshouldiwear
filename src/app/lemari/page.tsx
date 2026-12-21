import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AppHeader from "@/components/wardrobe/AppHeader";
import Wardrobe from "@/components/wardrobe/Wardrobe";
import { getSession } from "@/lib/auth";
import { listItems } from "@/lib/items";

export const metadata: Metadata = { title: "Lemari — WhatShouldIWear" };

// bagian yang butuh sesi & database dirender per permintaan; kerangkanya tampil seketika
async function Content() {
  const session = await getSession();
  if (!session) redirect("/masuk?next=/lemari");
  const items = await listItems(session.user.id);
  return (
    <>
      <AppHeader name={session.user.name} />
      <Wardrobe initial={items} />
    </>
  );
}

export default function LemariPage() {
  return (
    <main className="paper-bg min-h-svh pb-24 text-ink">
      <Suspense fallback={<p className="mx-auto max-w-6xl px-5 pt-16 text-sm text-ink/60 md:px-10">Membuka lemari…</p>}>
        <Content />
      </Suspense>
    </main>
  );
}
