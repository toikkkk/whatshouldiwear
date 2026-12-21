import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Masuk — WhatShouldIWear",
  description: "Masuk atau buat akun WhatShouldIWear untuk lemari digital dan pengingat outfit.",
};

export default function MasukPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
