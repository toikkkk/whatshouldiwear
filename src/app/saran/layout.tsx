import { redirect } from "next/navigation";
import { Suspense } from "react";
import Suggest from "@/components/wardrobe/Suggest";
import { getSession } from "@/lib/auth";

// /saran dan /saran/atur berbagi layout ini → pindah antar keduanya tidak mereset kota, cuaca, acara & pilihan outfit
async function Content() {
  const session = await getSession();
  if (!session) redirect("/masuk?next=/saran");
  return <Suggest name={session.user.name} />;
}

export default function SaranLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="paper-bg min-h-svh pb-24 text-ink md:pb-0">
      <Suspense fallback={<p className="mx-auto max-w-[1600px] px-6 pt-16 text-sm text-ink/60">Menyiapkan saran…</p>}>
        <Content />
      </Suspense>
      {children}
    </main>
  );
}
