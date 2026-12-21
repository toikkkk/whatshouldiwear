// Cloudflare R2 lewat API kompatibel S3. Bucket privat: upload & tampil memakai URL bertanda tangan sementara.
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} belum diisi di .env.local.`);
  return v;
}

let client: S3Client | null = null;
function r2() {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY") },
  });
  return client;
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;

/** URL PUT sementara (5 menit) untuk satu objek; tipe & ukuran dikunci di tanda tangan. */
export function uploadUrl(key: string, contentType: string, size: number) {
  return getSignedUrl(r2(), new PutObjectCommand({ Bucket: env("R2_BUCKET"), Key: key, ContentType: contentType, ContentLength: size }), {
    expiresIn: 300,
  });
}

/** URL GET sementara (1 jam) untuk menampilkan foto. */
export function viewUrl(key: string) {
  return getSignedUrl(r2(), new GetObjectCommand({ Bucket: env("R2_BUCKET"), Key: key }), { expiresIn: 3600 });
}

export function deleteObject(key: string) {
  return r2().send(new DeleteObjectCommand({ Bucket: env("R2_BUCKET"), Key: key }));
}

/** Baca objek di server (untuk proxy same-origin; canvas di browser tidak bisa memakai gambar lintas-origin tanpa CORS). */
export async function readObject(key: string) {
  const res = await r2().send(new GetObjectCommand({ Bucket: env("R2_BUCKET"), Key: key }));
  return { body: res.Body!.transformToWebStream(), type: res.ContentType ?? "application/octet-stream" };
}
