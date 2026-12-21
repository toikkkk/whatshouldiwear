// Foto yang ditampilkan panggung 3D di beranda: outfit contoh (file statis) atau susunan dari lemari user (blob).
import PHOTOS from "./outfit-photos.json";

export type StagePhoto = { id: string; map: string; depth: string; aspect: number; height: number };
export type SampleId = keyof typeof PHOTOS;

export const SAMPLE_IDS = Object.keys(PHOTOS) as SampleId[];
export const samplePhoto = (id: SampleId): StagePhoto => ({ id, map: `/outfits/${id}.webp`, depth: `/outfits/${id}-depth.png`, ...PHOTOS[id] });
