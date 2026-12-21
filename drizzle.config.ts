// Membuat/menyamakan tabel di Neon: npx drizzle-kit push
import { defineConfig } from "drizzle-kit";

process.loadEnvFile?.(".env.local");

export default defineConfig({
  schema: "./src/db/schema.ts",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
