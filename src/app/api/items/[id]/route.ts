import { getSession } from "@/lib/auth";
import { deleteItem } from "@/lib/items";
import { deleteObject } from "@/lib/r2";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/items/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Masuk dulu." }, { status: 401 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: "Baju tidak ditemukan." }, { status: 404 });

  const key = await deleteItem(session.user.id, id);
  if (!key) return Response.json({ error: "Baju tidak ditemukan." }, { status: 404 });
  await deleteObject(key).catch(() => undefined); // baris DB sudah terhapus; objek yatim di R2 tidak memblokir user
  return new Response(null, { status: 204 });
}
