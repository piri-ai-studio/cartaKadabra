import { db, json } from "../_db.js";

// Carica una foto (corpo della richiesta = il file immagine). Risponde con l'indirizzo da usare nel gestionale.
export async function onRequestPost({ request, env }) {
  try {
    const mime = (request.headers.get("content-type") || "").split(";")[0].trim();
    if (!/^image\/(jpeg|png|webp|gif)$/.test(mime)) return json({ errore: "Serve un'immagine JPEG, PNG, WebP o GIF" }, 415);
    const buf = new Uint8Array(await request.arrayBuffer());
    if (!buf.length) return json({ errore: "File vuoto" }, 400);
    if (buf.length > 1400000) return json({ errore: "Foto troppo grande (max 1,4 MB): riducila" }, 413);
    let s = ""; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));
    const k = crypto.randomUUID();
    const d = await db(env);
    await d.prepare("INSERT INTO foto (k, mime, b64, creato) VALUES (?1, ?2, ?3, ?4)").bind(k, mime, btoa(s), new Date().toISOString()).run();
    return json({ url: `/api/foto/${k}` });
  } catch (e) { return json({ errore: String(e.message || e) }, 500); }
}
