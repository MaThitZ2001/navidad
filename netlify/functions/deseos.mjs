import { getStore } from "@netlify/blobs";

const PERSONAS = ["Lina", "Mateo"];
const json = (data, status = 200) => Response.json(data, { status });

export default async (req) => {
  const store = getStore("deseos");
  const url = new URL(req.url);

  if (req.method === "GET") {
    const { blobs } = await store.list();
    const items = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
    items.sort((a, b) => b.fecha - a.fecha);
    return json(items);
  }

  if (req.method === "POST") {
    const d = await req.json().catch(() => ({}));
    const deseo = String(d.deseo || "").trim().slice(0, 140);
    const nota = String(d.nota || "").trim().slice(0, 200);
    if (!PERSONAS.includes(d.persona) || !deseo) return json({ error: "Datos inválidos" }, 400);
    const item = {
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      persona: d.persona, deseo, nota, regalado: false, fecha: Date.now(),
    };
    await store.setJSON(item.id, item);
    return json(item, 201);
  }

  if (req.method === "PATCH") {
    const item = await store.get(url.searchParams.get("id"), { type: "json" });
    if (!item) return json({ error: "No existe" }, 404);
    item.regalado = !item.regalado;
    await store.setJSON(item.id, item);
    return json(item);
  }

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id");
    if (id) await store.delete(id);
    return json({ ok: true });
  }

  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: "/api/deseos" };
