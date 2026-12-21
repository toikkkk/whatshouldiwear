"use client";
// Navigasi utama setelah login: sama di beranda & halaman aplikasi.
// Desktop: pil di header. HP: tab bar tetap di bawah layar (mudah dijangkau jempol).
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { transitionTo } from "@/lib/transition";

const ITEMS = [
  { href: "/saran", label: "Saran outfit", icon: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9Z" },
  { href: "/saran/atur", label: "Atur outfit", icon: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" },
  { href: "/lemari", label: "Lemari", icon: "M12 7a2 2 0 1 1 2-2M12 7v1.5L3 15.5a1 1 0 0 0 .6 1.8h16.8a1 1 0 0 0 .6-1.8L12 8.5" },
  { href: "/lemari/tambah", label: "Tambah baju", icon: "M12 5v14M5 12h14" },
];

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

export default function AppNav({ className = "" }: { className?: string }) {
  const path = usePathname();
  const router = useRouter();
  // klik biasa → animasi tirai; ctrl/cmd-klik tetap buka tab baru seperti link biasa
  const go = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    transitionTo(router, href);
  };
  return (
    <>
      <nav aria-label="Menu utama" className={`hidden rounded-full bg-black/15 p-1 backdrop-blur md:flex ${className}`}>
        {ITEMS.map((it) => {
          const on = path === it.href;
          return (
            <Link key={it.href} href={it.href} onClick={go(it.href)} aria-current={on ? "page" : undefined} className={`rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${on ? "bg-white text-ink" : "text-white/85 hover:bg-white/15"}`}>
              {it.label}
            </Link>
          );
        })}
      </nav>
      <nav aria-label="Menu utama" className="fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-full border border-ink/10 bg-white/95 p-1.5 shadow-[0_12px_30px_-10px_rgba(40,25,15,0.45)] backdrop-blur md:hidden">
        {ITEMS.map((it) => {
          const on = path === it.href;
          return (
            <Link key={it.href} href={it.href} onClick={go(it.href)} aria-current={on ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-semibold whitespace-nowrap ${on ? "bg-ink text-white" : "text-ink/70"}`}>
              <Icon d={it.icon} />
              {it.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
