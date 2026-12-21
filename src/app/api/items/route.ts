import { getDb } from "@/db";
import { items } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { listItems } from "@/lib/items";
import { parseItem, TYPES, warmthScore } from "@/lib/wardrobe";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Masuk dulu." }, { status: 401 });
  return Response.json({ items: await listItems(session.user.id) });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Masuk dulu untuk menambah baju." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const imageKey = body?.imageKey;
  // kunci foto harus milik user ini (dibuat oleh /api/uploads)
  const prefix = `users/${session.user.id}/items/`;
  if (typeof imageKey !== "string" || !imageKey.startsWith(prefix) || !/^[0-9a-f-]{36}\.(webp|jpg|png)$/.test(imageKey.slice(prefix.length)))
    return Response.json({ error: "Foto belum terunggah dengan benar." }, { status: 400 });
  const parsed = parseItem(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  const it = parsed.item;
  const [row] = await getDb()
    .insert(items)
    .values({
      userId: session.user.id,
      imageKey,
      name: it.name,
      type: it.type,
      category: TYPES[it.type].category,
      material: it.material,
      thickness: it.thickness,
      sleeve: it.sleeve,
      formality: it.formality,
      waterproof: it.waterproof,
      warmth: warmthScore(it.type, it.material, it.thickness),
    })
    .returning({ id: items.id });
  return Response.json({ id: row.id }, { status: 201 });
}
