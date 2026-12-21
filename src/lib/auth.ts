import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

function create() {
  return betterAuth({
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof create> | null = null;
export function getAuth() {
  instance ??= create();
  return instance;
}

/** Sesi user yang sedang login (server), atau null. */
export async function getSession() {
  const h = await headers(); // dibaca dulu: menandai halaman sebagai dinamis sebelum DB disentuh
  return getAuth().api.getSession({ headers: h });
}
