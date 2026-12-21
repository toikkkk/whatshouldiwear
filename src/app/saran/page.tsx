import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Suggest from "@/components/wardrobe/Suggest";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Saran outfit — WhatShouldIWear" };

async function Content() {
  const session = await getSession();
  if (!session) redirect("/masuk?next=/saran");
  return <Suggest name={session.user.name} />;
}

export default function SaranPage() {
  return (
    <main className="paper-bg min-h-svh pb-24 text-ink md:pb-0">
      <Suspense fallback={<p className="mx-auto max-w-[1600px] px-6 pt-16 text-sm text-ink/60">Menyiapkan saran…</p>}>
        <Content />
      </Suspense>
    </main>
  );
}
