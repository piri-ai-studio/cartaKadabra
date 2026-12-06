import { db, json } from "./_db.js";

// Ponte con la cartella Google Drive «Lavori cartacadabra», tramite uno script Google (Apps Script)
// pubblicato dall'account che vede la cartella. Indirizzo e chiave dello script stanno nella tabella config.
//   GET  /api/drive        → { collegato, files: [{ id, nome, creato }] }
//   GET  /api/drive?id=…   → scarica l'anteprima (1200 px), la salva tra le foto → { url }
//   POST /api/drive {url}  → salva l'indirizzo dello script dopo averlo provato
const conf = async d => Object.fromEntries((await d.prepare("SELECT k, v FROM config WHERE k LIKE 'drive_%'").all()).results.map(r => [r.k, r.v]));
const chiama = async (c, extra = "") => {
  const r = await fetch(`${c.drive_url}?k=${encodeURIComponent(c.drive_chiave || "")}${extra}`, { redirect: "follow" });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw new Error("Lo script Google non risponde come previsto: controlla che sia pubblicato per «Chiunque»"); }
  if (j.errore) throw new Error("Script Google: " + j.errore); return j;
};

export async function onRequestGet({ request, env }) {
  try {
    const d = await db(env), c = await conf(d);
    if (!c.drive_url) return json({ collegato: false });
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return json({ collegato: true, ...(await chiama(c)) });
    const j = await chiama(c, "&id=" + encodeURIComponent(id));
    const k = crypto.randomUUID();
    await d.prepare("INSERT INTO foto (k, mime, b64, creato) VALUES (?1, ?2, ?3, ?4)").bind(k, j.mime || "image/jpeg", j.b64, new Date().toISOString()).run();
    return json({ url: `/api/foto/${k}` });
  } catch (e) { return json({ errore: String(e.message || e) }, 502); }
}

export async function onRequestPost({ request, env }) {
  try {
    const d = await db(env); let b; try { b = await request.json(); } catch { return json({ errore: "Richiesta non valida" }, 400); }
    const url = String(b.url || "").trim().replace(/\?.*$/, "");
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return json({ errore: "Serve l'indirizzo dell'app web, che finisce con /exec" }, 400);
    const c = { ...(await conf(d)), drive_url: url }, j = await chiama(c);
    await d.prepare("INSERT OR REPLACE INTO config (k, v) VALUES ('drive_url', ?1)").bind(url).run();
    return json({ ok: true, foto: (j.files || []).length });
  } catch (e) { return json({ errore: String(e.message || e) }, 502); }
}
