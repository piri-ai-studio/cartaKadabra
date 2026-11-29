import { db, json } from "./_db.js";

// Tutto il gestionale è un unico documento JSON con un numero di versione:
// se due dispositivi salvano insieme, il secondo riceve 409 con i dati aggiornati.
export async function onRequestGet({ env }) {
  try {
    const d = await db(env);
    const r = await d.prepare("SELECT dati, versione, aggiornato FROM stato WHERE id = 'main'").first();
    return json(r ? { dati: JSON.parse(r.dati), versione: r.versione, aggiornato: r.aggiornato } : { dati: null, versione: 0 });
  } catch (e) { return json({ errore: String(e.message || e) }, 500); }
}

export async function onRequestPut({ request, env }) {
  try {
    const d = await db(env);
    let b; try { b = await request.json(); } catch { return json({ errore: "Richiesta non valida" }, 400); }
    if (!b || typeof b.dati !== "object" || b.dati === null) return json({ errore: "Dati mancanti" }, 400);
    const testo = JSON.stringify(b.dati);
    if (testo.length > 1800000) return json({ errore: "Dati troppo grandi: ci sono ancora foto dentro" }, 413);
    const cur = await d.prepare("SELECT dati, versione FROM stato WHERE id = 'main'").first();
    const base = cur ? cur.versione : 0;
    if (cur && b.versione !== base) return json({ errore: "conflitto", dati: JSON.parse(cur.dati), versione: base }, 409);
    const v = base + 1, ora = new Date().toISOString();
    const res = await d.prepare(
      "INSERT INTO stato (id, dati, versione, aggiornato) VALUES ('main', ?1, ?2, ?3) " +
      "ON CONFLICT(id) DO UPDATE SET dati = ?1, versione = ?2, aggiornato = ?3 WHERE stato.versione = ?4"
    ).bind(testo, v, ora, base).run();
    if (!res.meta.changes) {
      const now = await d.prepare("SELECT dati, versione FROM stato WHERE id = 'main'").first();
      return json({ errore: "conflitto", dati: JSON.parse(now.dati), versione: now.versione }, 409);
    }
    // copia di sicurezza: le ultime 100 versioni
    await d.batch([
      d.prepare("INSERT OR REPLACE INTO storico (versione, dati, salvato) VALUES (?1, ?2, ?3)").bind(v, testo, ora),
      d.prepare("DELETE FROM storico WHERE versione <= ?1").bind(v - 100),
    ]);
    return json({ versione: v, aggiornato: ora });
  } catch (e) { return json({ errore: String(e.message || e) }, 500); }
}
