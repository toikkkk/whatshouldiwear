"use client";
// Transisi antar halaman aplikasi: tirai naik menutup layar → pindah halaman → (PageCurtain) tirai terangkat & isi baru masuk.
import gsap from "gsap";

type Router = { push: (href: string, opts?: { scroll?: boolean }) => void };
const group = (p: string) => (p.startsWith("/saran") ? "/saran" : p);

export function transitionTo(router: Router, href: string) {
  const el = document.getElementById("page-curtain");
  const from = window.location.pathname;
  // /saran ↔ /saran/atur berbagi layout: tanpa tirai supaya kota/cuaca/pilihan tidak hilang
  if (!el || from === href || group(from) === group(href) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    router.push(href, { scroll: group(from) !== group(href) });
    return;
  }
  el.dataset.state = "cover";
  gsap.killTweensOf(el);
  gsap.timeline()
    .set(el, { display: "grid", yPercent: 100, borderTopLeftRadius: "50% 18%", borderTopRightRadius: "50% 18%" })
    .to(el, { yPercent: 0, borderTopLeftRadius: "0% 0%", borderTopRightRadius: "0% 0%", duration: 0.6, ease: "power4.inOut" })
    .fromTo(el.querySelector(".curtain-mark"), { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "back.out(2)" }, "-=0.25")
    .add(() => router.push(href));
}
