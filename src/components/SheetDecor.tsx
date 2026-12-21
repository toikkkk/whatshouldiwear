"use client";
// Dekorasi latar lembar netral: garis isobar ala peta cuaca, gumpalan warna tema yang melayang,
// dan ikon cuaca bergaris dengan parallax. Semua di belakang konten (pointer-events: none).
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { Mountain, Rain, Sun } from "./Icons";

/** Kontur tertutup bergelombang (deterministik) → path SVG halus. */
function contour(cx: number, cy: number, r: number, seed: number) {
  const n = 56;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + 0.13 * Math.sin(3 * a + seed) + 0.06 * Math.sin(5 * a + seed * 1.7) + 0.04 * Math.cos(2 * a - seed));
    // dibulatkan: Math.sin/cos server (Node) & browser bisa beda di digit terakhir → hydration mismatch
    return [Math.round((cx + rr * Math.cos(a)) * 100) / 100, Math.round((cy + rr * Math.sin(a) * 0.82) * 100) / 100] as const;
  });
  const mid = (p: readonly [number, number], q: readonly [number, number]) => [Math.round((p[0] + q[0]) * 50) / 100, Math.round((p[1] + q[1]) * 50) / 100];
  let d = `M${mid(pts[n - 1], pts[0]).join(",")}`;
  for (let i = 0; i < n; i++) d += ` Q${pts[i].join(",")} ${mid(pts[i], pts[(i + 1) % n]).join(",")}`;
  return d + "Z";
}

function Isobars({ className, seed, rings = 6, label }: { className: string; seed: number; rings?: number; label: number }) {
  return (
    <svg viewBox="0 0 1000 900" className={`absolute ${className}`} fill="none" aria-hidden>
      {Array.from({ length: rings }, (_, k) => (
        <path key={k} d={contour(500, 450, 70 + k * 62, seed + k * 0.35)} stroke="currentColor" strokeWidth={k === rings - 1 ? 1.6 : 1.1} strokeDasharray={k % 3 === 2 ? "6 8" : undefined} />
      ))}
      {[1, 3, 5].filter((k) => k < rings).map((k) => (
        <text key={k} x={500 + 70 + k * 62 + 8} y={455} fontSize="15" fill="currentColor" fontFamily="var(--font-body)">
          {label + k * 2}
        </text>
      ))}
      <text x={482} y={458} fontSize="26" fontWeight="700" fill="currentColor" fontFamily="var(--font-display-face)">
        {seed > 2 ? "R" : "T"}
      </text>
    </svg>
  );
}

const ICONS = [
  { I: Sun, cls: "left-[6%] top-[9%] h-16 w-16", speed: -60 },
  { I: Rain, cls: "right-[8%] top-[30%] h-20 w-20", speed: -120 },
  { I: Mountain, cls: "left-[10%] top-[52%] h-24 w-24", speed: -40 },
  { I: Sun, cls: "right-[14%] top-[70%] h-12 w-12", speed: -90 },
  { I: Rain, cls: "left-[42%] top-[88%] h-14 w-14", speed: -70 },
];

type Seg = { d: string; box: [number, number, number, number] };

/** Jalur berkelok kiri–kanan sepanjang lembar, dipecah per belokan (koordinat piksel). */
function trailSegments(w: number, h: number): Seg[] {
  const left = w < 768 ? w * 0.06 : w * 0.05;
  const right = w - left;
  const seg = w < 768 ? 520 : 760; // jarak vertikal tiap belokan
  const curves: number[][] = [[w * 0.5, 0, w * 0.5, seg * 0.35, right, seg * 0.2, right, seg * 0.6]];
  let y = seg * 0.6;
  let side = 1;
  while (y < h - 40) {
    const ny = Math.min(h - 20, y + seg);
    const from = side ? right : left;
    const to = side ? left : right;
    curves.push([from, y, from, y + seg * 0.45, to, ny - seg * 0.45, to, ny]);
    y = ny;
    side = 1 - side;
  }
  // tiap belokan dipecah jadi 4 sub-kurva (de Casteljau) → kotak SVG kecil, repaint per frame kecil
  const split = (c: number[], t: number) => {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = c;
    const l = (a: number, b: number) => a + (b - a) * t;
    const ax = l(x0, x1), ay = l(y0, y1), bx = l(x1, x2), by = l(y1, y2), cx = l(x2, x3), cy = l(y2, y3);
    const dx = l(ax, bx), dy = l(ay, by), ex = l(bx, cx), ey = l(by, cy);
    const fx = l(dx, ex), fy = l(dy, ey);
    return [[x0, y0, ax, ay, dx, dy, fx, fy], [fx, fy, ex, ey, cx, cy, x3, y3]];
  };
  const pieces = curves.flatMap((c) => {
    const [a, rest] = split(c, 0.25);
    const [b, rest2] = split(rest, 1 / 3);
    const [cc, d] = split(rest2, 0.5);
    return [a, b, cc, d];
  });
  return pieces.map(([x0, y0, c1x, c1y, c2x, c2y, x1, y1]) => {
    const xs = [x0, c1x, c2x, x1];
    const ys = [y0, c1y, c2y, y1];
    const pad = 12;
    const bx = Math.min(...xs) - pad;
    const by = Math.min(...ys) - pad;
    return {
      d: `M${x0},${y0} C${c1x},${c1y} ${c2x},${c2y} ${x1},${y1}`,
      box: [bx, by, Math.max(...xs) + pad - bx, Math.max(...ys) + pad - by],
    };
  });
}

const NS = "http://www.w3.org/2000/svg";

export default function SheetDecor() {
  const root = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

  // Garis yang tergambar mengikuti scroll. Dipecah jadi beberapa SVG kecil (satu per belokan):
  // hanya potongan yang sedang tergambar yang di-repaint, bukan satu SVG raksasa setinggi halaman.
  useGSAP(() => {
    const el = root.current!;
    const box = trail.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let parts: { path: SVGPathElement; len: number; start: number; shown: number }[] = [];
    let total = 1;
    const layout = () => {
      box.replaceChildren();
      parts = [];
      total = 0;
      for (const sgm of trailSegments(el.offsetWidth, el.offsetHeight)) {
        const [x, y, w, h] = sgm.box;
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
        svg.setAttribute("width", String(w));
        svg.setAttribute("height", String(h));
        svg.setAttribute("fill", "none");
        svg.style.cssText = `position:absolute;left:${x}px;top:${y}px;overflow:visible`;
        const guide = document.createElementNS(NS, "path");
        guide.setAttribute("d", sgm.d);
        guide.setAttribute("stroke", "rgb(29 26 22 / 0.12)");
        guide.setAttribute("stroke-width", "1.5");
        guide.setAttribute("stroke-dasharray", "4 10");
        guide.setAttribute("stroke-linecap", "round");
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", sgm.d);
        path.setAttribute("stroke", "var(--wx-bg)");
        path.setAttribute("stroke-width", "3");
        path.setAttribute("stroke-linecap", "round");
        svg.append(guide, path);
        box.append(svg);
        const len = path.getTotalLength();
        path.style.strokeDasharray = `${len}`;
        path.style.strokeDashoffset = `${len}`;
        parts.push({ path, len, start: total, shown: 0 });
        total += len;
      }
    };
    const draw = (p: number) => {
      const target = p * total;
      for (const part of parts) {
        const shown = Math.max(0, Math.min(part.len, target - part.start));
        if (Math.abs(shown - part.shown) < 0.5) continue; // potongan yang tidak berubah tidak disentuh
        part.shown = shown;
        part.path.style.strokeDashoffset = `${part.len - shown}`;
      }
      const cur = parts.find((pt) => target <= pt.start + pt.len) ?? parts[parts.length - 1];
      if (!cur) return;
      const pt = cur.path.getPointAtLength(Math.max(0, Math.min(cur.len, target - cur.start)));
      gsap.set(dot.current, { x: pt.x, y: pt.y, autoAlpha: p > 0.002 && p < 0.998 ? 1 : 0 });
    };
    layout();
    if (reduced) {
      draw(1);
      return;
    }
    draw(0);
    // roda mouse bergerak per "klik" → progres di-tween supaya garis meluncur, bukan melompat
    const pen = { p: 0 };
    const glide = (p: number) => gsap.to(pen, { p, duration: 0.5, ease: "power2.out", overwrite: true, onUpdate: () => draw(pen.p) });
    ScrollTrigger.create({
      trigger: el,
      start: "top 70%",
      end: "bottom bottom",
      refreshPriority: -1, // dihitung setelah pin "Cara kerja" menambah ruang scroll
      onRefresh: (self) => {
        layout();
        pen.p = self.progress;
        draw(self.progress);
      },
      onUpdate: (self) => glide(self.progress),
    });
  }, { scope: root });

  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // ikon bergeser lebih lambat/cepat dari scroll → kedalaman
    gsap.utils.toArray<HTMLElement>(".deco-icon").forEach((el) => {
      gsap.to(el, {
        y: Number(el.dataset.speed),
        rotate: Number(el.dataset.speed) / 6,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 1 },
      });
    });
  }, { scope: root });

  return (
    <div ref={root} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-[32px]">
      {/* gumpalan warna tema yang melayang pelan */}
      <span className="drift absolute top-[4%] -left-40 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--wx-bg)_28%,transparent),transparent_65%)]" />
      <span className="drift drift-b absolute top-[34%] -right-48 h-[700px] w-[700px] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--wx-soft)_70%,transparent),transparent_65%)]" />
      <span className="drift drift-c absolute top-[64%] -left-32 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--wx-bg)_22%,transparent),transparent_65%)]" />

      {/* garis isobar */}
      <div className="text-ink/[0.09]">
        <Isobars className="-top-40 -right-56 w-[900px]" seed={1.2} label={1004} />
        <Isobars className="top-[42%] -left-72 w-[1000px]" seed={3.4} rings={7} label={1008} />
        <Isobars className="-right-64 bottom-[2%] w-[820px]" seed={0.6} rings={5} label={1012} />
      </div>

      {/* garis scroll: jalur samar + garis tema yang tergambar + titik pena */}
      <div ref={trail} className="trail absolute inset-0" />
      <span ref={dot} className="invisible absolute top-0 left-0 -mt-2.5 -ml-2.5 grid h-5 w-5 place-items-center rounded-full bg-wx shadow-[0_0_0_6px_color-mix(in_srgb,var(--wx-bg)_22%,transparent),0_0_24px_4px_color-mix(in_srgb,var(--wx-bg)_45%,transparent)]">
        <span className="h-1.5 w-1.5 rounded-full bg-white" />
      </span>

      {/* ikon cuaca bergaris */}
      {ICONS.map(({ I, cls, speed }, i) => (
        <span key={i} data-speed={speed} className={`deco-icon absolute hidden text-ink/[0.12] md:block ${cls}`}>
          <I className="h-full w-full" />
        </span>
      ))}
    </div>
  );
}
