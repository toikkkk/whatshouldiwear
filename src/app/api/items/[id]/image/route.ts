// Foto baju lewat origin yang sama (dipakai beranda untuk menyusun outfit di canvas). Hanya pemilik yang boleh membaca.
import { getSession } from "@/lib/auth";
import { getItemKey } from "@/lib/items";
import { readObject } from "@/lib/r2";

export async function GET(_req: Request, ctx: RouteContext<"/api/items/[id]/image">) {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const key = await getItemKey(session.user.id, id);
  if (!key) return new Response(null, { status: 404 });
  const obj = await readObject(key);
  // foto per id tidak pernah berubah (ganti foto = baju baru), jadi boleh di-cache lama di browser user saja
  return new Response(obj.body, { headers: { "Content-Type": obj.type, "Cache-Control": "private, max-age=86400" } });
}
