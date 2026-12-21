import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Masuk — WhatShouldIWear",
  description: "Masuk atau buat akun WhatShouldIWear untuk lemari digital dan pengingat outfit.",
};

type Search = Promise<Record<string, string | string[] | undefined>>;

// sudah login (mis. kembali lewat tombol/geser "back") → langsung ke aplikasi; redirect = replace, riwayat tetap bersih
async function SignedInRedirect({ searchParams }: { searchParams: Search }) {
  const session = await getSession();
  if (!session) return null;
  const next = (await searchParams).next;
  // hanya path internal, supaya ?next= tidak bisa dipakai mengalihkan ke situs lain
  redirect(typeof next === "string" && /^\/(?!\/)/.test(next) ? next : "/saran");
}

export default function MasukPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <Suspense>
        <SignedInRedirect searchParams={searchParams} />
      </Suspense>
      <Suspense>
        <AuthForm />
      </Suspense>
    </>
  );
}
