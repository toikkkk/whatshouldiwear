import type { WeatherKind } from "@/lib/weather";

type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const Sun = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
  </svg>
);
export const Mountain = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M2.5 19.5 9 8.5l4 6.5 2.5-3.5 6 8Z" />
    <path d="M7.2 11.6 9 13l1.8-1.5" />
  </svg>
);
export const Rain = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M7 14.5h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 6a4.25 4.25 0 0 0 0 8.5Z" />
    <path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" />
  </svg>
);
export const Arrow = ({ className, dir = "right" }: P & { dir?: "left" | "right" | "down" }) => (
  <svg viewBox="0 0 24 24" className={className} {...base} style={{ transform: dir === "left" ? "scaleX(-1)" : dir === "down" ? "rotate(90deg)" : undefined }}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export const Pin = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);

export const WEATHER_ICON: Record<WeatherKind, (p: P) => React.ReactElement> = { kemarau: Sun, hujan: Rain, sejuk: Mountain };
