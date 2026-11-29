import { db } from "../_db.js";

export async function onRequestGet({ params, env }) {
  const d = await db(env);
  const r = await d.prepare("SELECT mime, b64 FROM foto WHERE k = ?1").bind(String(params.k)).first();
  if (!r) return new Response("Foto non trovata", { status: 404 });
  const bin = atob(r.b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return new Response(out, { headers: { "content-type": r.mime, "cache-control": "private, max-age=31536000, immutable" } });
}
