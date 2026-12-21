import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AddItemForm from "@/components/wardrobe/AddItemForm";
import AppHeader from "@/components/wardrobe/AppHeader";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Tambah baju — WhatShouldIWear" };

async function Content() {
  const session = await getSession();
  if (!session) redirect("/masuk?next=/lemari/tambah");
  return (
    <>
      <AppHeader name={session.user.name} />
      <AddItemForm />
    </>
  );
}

export default function TambahPage() {
  return (
    <main className="paper-bg min-h-svh pb-24 text-ink">
      <Suspense fallback={<p className="mx-auto max-w-6xl px-5 pt-16 text-sm text-ink/60 md:px-10">Menyiapkan…</p>}>
        <Content />
      </Suspense>
    </main>
  );
}
