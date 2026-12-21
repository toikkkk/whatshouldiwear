import { WEATHER_ORDER, type WeatherKind } from "@/lib/weather";

// Tint di atas foto bokeh. Hero: pekat kiri/kanan (teks), terbuka di tengah (outfit).
export const TINT_HERO =
  "linear-gradient(90deg, var(--wx-bg) 0%, color-mix(in srgb, var(--wx-bg) 78%, transparent) 30%, color-mix(in srgb, var(--wx-bg) 22%, transparent) 50%, color-mix(in srgb, var(--wx-bg) 78%, transparent) 72%, var(--wx-bg) 100%), linear-gradient(0deg, color-mix(in srgb, var(--wx-deep) 75%, transparent) 0%, transparent 28%)";

/** Latar foto bokeh per musim (crossfade saat cuaca berganti) + tint warna tema + lapisan redup saat hero tertutup. */
/** inGlOnDesktop: di ≥768px foto & tint digambar oleh WebGL (Scenery), jadi versi DOM disembunyikan. */
export default function Backdrop({ weather, tint, className = "", inGlOnDesktop = false }: { weather: WeatherKind; tint: string; className?: string; inGlOnDesktop?: boolean }) {
  const dom = inGlOnDesktop ? "md:hidden" : "";
  return (
    <>
      <div aria-hidden className={`pointer-events-none absolute -inset-8 ${dom} ${className}`}>
        {WEATHER_ORDER.map((w) => (
          <div
            key={w}
            className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
            style={{ backgroundImage: `url(/bg/${w}.webp)`, opacity: w === weather ? 1 : 0 }}
          />
        ))}
      </div>
      <div aria-hidden className={`pointer-events-none absolute inset-0 ${dom}`} style={{ background: tint }} />
      {/* digelapkan oleh GSAP saat kartu berikutnya menumpuk di atasnya */}
      <div aria-hidden className="shade pointer-events-none absolute inset-0 z-40 bg-black opacity-0" />
    </>
  );
}
