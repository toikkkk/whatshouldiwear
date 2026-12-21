"use client";
// Tirai transisi global (dipasang sekali di root layout). Setelah URL berganti: tirai terangkat, isi halaman baru masuk berurutan.
import gsap from "gsap";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export default function PageCurtain() {
  const path = usePathname();
  useEffect(() => {
    const el = document.getElementById("page-curtain");
    if (!el || el.dataset.state !== "cover") return;
    el.dataset.state = "";
    // tunggu halaman baru tergambar dulu supaya tidak terlihat kosong
    const t = setTimeout(() => {
      gsap.timeline()
        .to(el.querySelector(".curtain-mark"), { autoAlpha: 0, scale: 0.8, duration: 0.2 })
        .to(el, { yPercent: -100, borderBottomLeftRadius: "50% 18%", borderBottomRightRadius: "50% 18%", duration: 0.7, ease: "power4.inOut" }, "<0.05")
        .set(el, { display: "none", borderBottomLeftRadius: 0, borderBottomRightRadius: 0 });
      const items = document.querySelectorAll("main > section > *, main > div > *");
      gsap.fromTo(items, { y: 48, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: "expo.out", stagger: 0.07, delay: 0.25, clearProps: "transform,opacity,visibility" });
    }, 180);
    return () => clearTimeout(t);
  }, [path]);

  return (
    <div id="page-curtain" aria-hidden className="pointer-events-none fixed inset-0 z-[100] hidden place-items-center bg-ink">
      <span className="curtain-mark grid h-16 w-16 place-items-center rounded-2xl bg-white font-display text-lg font-extrabold text-ink">WSI</span>
    </div>
  );
}
