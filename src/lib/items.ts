// Akses data lemari di server (dipakai halaman & API). Selalu dibatasi ke user yang login.
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { items, type Item } from "@/db/schema";
import { viewUrl } from "./r2";

export type ItemView = Omit<Item, "userId" | "imageKey" | "createdAt"> & { imageUrl: string; createdAt: string };

export async function listItems(userId: string): Promise<ItemView[]> {
  const rows = await getDb().select().from(items).where(eq(items.userId, userId)).orderBy(desc(items.createdAt));
  return Promise.all(
    rows.map(async (r) => ({
      id: r.id, name: r.name, type: r.type, category: r.category, material: r.material, thickness: r.thickness, sleeve: r.sleeve,
      formality: r.formality, waterproof: r.waterproof, warmth: r.warmth, createdAt: r.createdAt.toISOString(), imageUrl: await viewUrl(r.imageKey),
    })),
  );
}

/** Hapus satu baju milik user; mengembalikan kunci foto agar bisa dihapus dari R2, atau null kalau tidak ada. */
export async function deleteItem(userId: string, id: string) {
  const [row] = await getDb().delete(items).where(and(eq(items.id, id), eq(items.userId, userId))).returning({ imageKey: items.imageKey });
  return row?.imageKey ?? null;
}

/** Kunci foto satu baju, hanya kalau milik user ini. */
export async function getItemKey(userId: string, id: string) {
  const [row] = await getDb().select({ imageKey: items.imageKey }).from(items).where(and(eq(items.id, id), eq(items.userId, userId))).limit(1);
  return row?.imageKey ?? null;
}
