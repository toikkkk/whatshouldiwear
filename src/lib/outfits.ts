import type { EventKind, GenderKind, WeatherKind } from "./weather";

export type Outfit = {
  name: string;
  reason: string;
  pieces: string[];
  colors: [string, string, string]; // atasan, bawahan, alas kaki (untuk swatch)
};

// Foto tiap outfit: public/outfits/<gender>-<cuaca>-<acara>.webp
type OutfitSet = Record<WeatherKind, Record<EventKind, Outfit>>;

const COWOK: OutfitSet = {
  kemarau: {
    santai: {
      name: "Adem Santai",
      reason: "Kaos katun tipis dan celana pendek bikin udara mengalir; topi menahan silau matahari kemarau.",
      pieces: ["Kaos katun", "Celana pendek", "Topi", "Sneakers"],
      colors: ["#F4EFE6", "#D9C3A0", "#F7F4EE"],
    },
    kampus: {
      name: "Linen Kampus",
      reason: "Kemeja linen lengan pendek tetap sopan di kelas tapi tidak gerah; tote muat laptop.",
      pieces: ["Kemeja linen", "Chino", "Tote bag", "Sneakers"],
      colors: ["#C9D8B6", "#E3D3B5", "#F7F4EE"],
    },
    formal: {
      name: "Putih Rapi",
      reason: "Kemeja putih lengan panjang memantulkan panas dan tetap rapi untuk acara resmi.",
      pieces: ["Kemeja putih", "Celana bahan", "Pantofel"],
      colors: ["#FBFAF7", "#26324A", "#2A1C14"],
    },
  },
  hujan: {
    santai: {
      name: "Jas Hujan Kuning",
      reason: "Jas hujan PVC menahan air sampai lutut; sepatu bot karet aman dari genangan dan banjir kecil.",
      pieces: ["Jas hujan", "Celana quick-dry", "Sepatu bot karet"],
      colors: ["#F2C230", "#2E3A40", "#1F2A2E"],
    },
    kampus: {
      name: "Windbreaker Kampus",
      reason: "Windbreaker berhudi ringan dan cepat kering; muat dilipat di tas saat hujan reda.",
      pieces: ["Windbreaker", "Jogger", "Sneakers"],
      colors: ["#E8674A", "#23272E", "#E9E6E0"],
    },
    formal: {
      name: "Trench Klasik",
      reason: "Trench coat menutup baju formal dari cipratan; bisa dilepas begitu sampai ruangan.",
      pieces: ["Trench coat", "Kemeja", "Celana bahan", "Sepatu kulit"],
      colors: ["#C8A46C", "#2B2B30", "#3A2518"],
    },
  },
  sejuk: {
    santai: {
      name: "Hoodie Hangat",
      reason: "Hoodie fleece dan kupluk cukup untuk malam sejuk di Batu atau Bromo tanpa jaket tebal.",
      pieces: ["Hoodie", "Jogger", "Kupluk", "Sneakers"],
      colors: ["#D9CCB4", "#3A3F47", "#F2EFE9"],
    },
    kampus: {
      name: "Flanel Kampus",
      reason: "Kemeja flanel terbuka di atas kaos: hangat di pagi sejuk, mudah dilepas saat siang mulai panas.",
      pieces: ["Kemeja flanel", "Kaos", "Chino", "Tote bag"],
      colors: ["#A6492F", "#D8C7A4", "#EDE6DA"],
    },
    formal: {
      name: "Blazer Camel",
      reason: "Blazer di atas kemeja menahan udara sejuk ruangan dan pegunungan, tetap resmi tanpa kepanasan.",
      pieces: ["Blazer", "Kemeja", "Celana bahan", "Pantofel"],
      colors: ["#C29A62", "#2E2A26", "#1E1712"],
    },
  },
};

const CEWEK: OutfitSet = {
  kemarau: {
    santai: {
      name: "Kulot Adem",
      reason: "Blus katun longgar dan kulot linen bikin udara mengalir; bucket hat menahan terik siang.",
      pieces: ["Blus katun", "Kulot linen", "Bucket hat", "Sneakers"],
      colors: ["#F6F3EC", "#DCCAA8", "#F7F4EE"],
    },
    kampus: {
      name: "Kemeja & Rok Plisket",
      reason: "Kemeja katun oversize dan rok plisket panjang tetap sopan di kelas, tapi tidak gerah.",
      pieces: ["Kemeja katun", "Rok plisket", "Tote bag", "Sneakers"],
      colors: ["#BCD3EA", "#EFE5D2", "#F7F4EE"],
    },
    formal: {
      name: "Blus Putih Rapi",
      reason: "Blus putih lengan panjang memantulkan panas; celana kulot bahan tetap resmi dan leluasa.",
      pieces: ["Blus putih", "Celana kulot bahan", "Pump hak tahu"],
      colors: ["#FBFAF7", "#26324A", "#D8B99A"],
    },
  },
  hujan: {
    santai: {
      name: "Jas Hujan Lilac",
      reason: "Jas hujan PVC menahan air sampai lutut; sepatu bot karet aman dari genangan.",
      pieces: ["Jas hujan", "Celana quick-dry", "Sepatu bot karet"],
      colors: ["#C9A3D4", "#3A3F47", "#1F2A2E"],
    },
    kampus: {
      name: "Windbreaker Sage",
      reason: "Windbreaker berhudi ringan dan cepat kering; celana lebar hitam tidak kelihatan kotor kena cipratan.",
      pieces: ["Windbreaker", "Celana kulot", "Sneakers"],
      colors: ["#9DB39A", "#1F1F22", "#F2EFE9"],
    },
    formal: {
      name: "Trench Midi",
      reason: "Trench coat midi menutup baju formal dari cipratan; ankle boots aman di jalan basah.",
      pieces: ["Trench coat", "Blus", "Celana bahan", "Ankle boots"],
      colors: ["#CDAE7D", "#1E1E22", "#151515"],
    },
  },
  sejuk: {
    santai: {
      name: "Hoodie Pink",
      reason: "Hoodie fleece dan kupluk rajut cukup untuk malam sejuk di Batu atau Bromo.",
      pieces: ["Hoodie", "Jogger", "Kupluk", "Sneakers"],
      colors: ["#E3B8B5", "#C9CACC", "#F2EFE9"],
    },
    kampus: {
      name: "Kardigan Kampus",
      reason: "Kardigan rajut di atas kaos: hangat di pagi sejuk, mudah dilepas saat siang mulai panas.",
      pieces: ["Kardigan rajut", "Kaos", "Jeans", "Tote bag"],
      colors: ["#E2D6BF", "#9DB7D5", "#F2EFE9"],
    },
    formal: {
      name: "Blazer & Rok Midi",
      reason: "Blazer di atas blus menahan udara sejuk ruangan; rok midi plisket tetap anggun dan resmi.",
      pieces: ["Blazer", "Blus", "Rok midi", "Pump hak tahu"],
      colors: ["#C29A62", "#1C1C1F", "#151515"],
    },
  },
};

export const OUTFITS: Record<GenderKind, OutfitSet> = { cowok: COWOK, cewek: CEWEK };
