// Cuaca: kode WMO Open-Meteo → 2 musim Indonesia (kemarau, hujan) + "sejuk" untuk dataran tinggi/malam.
// Tanpa alias path supaya bisa dicek langsung dengan `node scripts/check-weather.ts`.

export type WeatherKind = "kemarau" | "hujan" | "sejuk";
export type EventKind = "santai" | "kampus" | "formal";
export type GenderKind = "cowok" | "cewek";

export type LiveWeather = {
  city: string;
  temp: number;
  code: number;
  label: string;
  humidity: number;
  wind: number;
};

export type Theme = {
  label: string;
  bg: string; // warna kartu hero
  deep: string; // warna bingkai luar & bayangan
  soft: string; // aksen terang (chip aktif, sorotan)
  headline: [string, string];
};

// Semua bg lolos kontras ≥4.5:1 dengan teks putih (dicek di scripts/check-weather.ts).
export const THEMES: Record<WeatherKind, Theme> = {
  kemarau: { label: "Kemarau", bg: "#B4501A", deep: "#7A3210", soft: "#FFD29E", headline: ["Terik di luar,", "tetap adem."] },
  hujan: { label: "Hujan", bg: "#2C5868", deep: "#1A3742", soft: "#BFE3EE", headline: ["Hujan turun,", "tetap rapi."] },
  sejuk: { label: "Sejuk", bg: "#566B52", deep: "#384836", soft: "#DCE8C8", headline: ["Udara sejuk,", "tetap hangat."] },
};

export const WEATHER_ORDER: WeatherKind[] = ["kemarau", "hujan", "sejuk"];
export const EVENT_ORDER: EventKind[] = ["santai", "kampus", "formal"];
export const GENDER_ORDER: GenderKind[] = ["cewek", "cowok"];
export const GENDER_LABEL: Record<GenderKind, string> = { cewek: "Cewek", cowok: "Cowok" };
export const EVENT_LABEL: Record<EventKind, string> = { santai: "Santai", kampus: "Kampus", formal: "Formal" };

const RAIN = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);

export function classify(code: number, temp: number): WeatherKind {
  if (RAIN.has(code)) return "hujan";
  if (temp < 23) return "sejuk"; // mis. Malang, Batu, Bandung pagi/malam
  return "kemarau";
}

export function codeLabel(code: number): string {
  if (code === 0) return "Cerah";
  if (code <= 2) return "Cerah berawan";
  if (code === 3) return "Berawan";
  if (code === 45 || code === 48) return "Berkabut";
  if (code >= 51 && code <= 57) return "Gerimis";
  if (code >= 61 && code <= 67) return "Hujan";
  if (code >= 80 && code <= 82) return "Hujan lokal";
  if (code >= 95) return "Badai petir";
  return "Berawan";
}

export async function fetchWeather(city: string, signal?: AbortSignal): Promise<LiveWeather> {
  const q = city.trim();
  if (!q) throw new Error("Isi nama kota dulu, ya.");
  if (q.length > 80) throw new Error("Nama kota terlalu panjang.");

  const geo = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=id&format=json`,
    { signal },
  );
  if (!geo.ok) throw new Error("Layanan lokasi sedang gangguan. Coba lagi nanti.");
  const place = (await geo.json()).results?.[0];
  if (!place) throw new Error(`Kota "${q}" tidak ditemukan.`);

  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`,
    { signal },
  );
  if (!res.ok) throw new Error("Data cuaca belum bisa diambil. Coba lagi nanti.");
  const c = (await res.json()).current;
  return {
    city: place.name,
    temp: Math.round(c.temperature_2m),
    code: c.weather_code,
    label: codeLabel(c.weather_code),
    humidity: Math.round(c.relative_humidity_2m),
    wind: Math.round(c.wind_speed_10m),
  };
}
