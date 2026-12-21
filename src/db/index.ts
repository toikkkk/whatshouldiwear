import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diisi di .env.local (connection string Neon).");
  return drizzle(neon(url), { schema });
}

// dibuat saat pertama dipakai, supaya build tetap jalan walau .env.local belum diisi
let instance: ReturnType<typeof create> | null = null;
export function getDb() {
  instance ??= create();
  return instance;
}
