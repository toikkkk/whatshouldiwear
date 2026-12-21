// Minta URL upload sementara ke R2. Browser lalu mengirim foto langsung ke R2 (tidak lewat server ini).
import { getSession } from "@/lib/auth";
import { MAX_UPLOAD_BYTES, UPLOAD_TYPES, uploadUrl } from "@/lib/r2";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Masuk dulu untuk menambah baju." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { contentType?: unknown; size?: unknown } | null;
  const contentType = body?.contentType;
  const size = body?.size;
  if (typeof contentType !== "string" || !UPLOAD_TYPES.includes(contentType as (typeof UPLOAD_TYPES)[number]))
    return Response.json({ error: "Foto harus berformat WebP, JPEG, atau PNG." }, { status: 400 });
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0 || size > MAX_UPLOAD_BYTES)
    return Response.json({ error: "Ukuran foto maksimal 5 MB." }, { status: 400 });

  const ext = contentType === "image/png" ? "png" : contentType === "image/jpeg" ? "jpg" : "webp";
  const key = `users/${session.user.id}/items/${crypto.randomUUID()}.${ext}`;
  return Response.json({ key, url: await uploadUrl(key, contentType, size) });
}
