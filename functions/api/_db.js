// Tabelle del gestionale su Cloudflare D1 (binding "DB"). Si creano da sole alla prima richiesta.
let pronto = false;
export async function db(env) {
  if (!env.DB) throw new Error("Database D1 non collegato (binding DB)");
  if (!pronto) {
    await env.DB.batch([
      env.DB.prepare("CREATE TABLE IF NOT EXISTS stato (id TEXT PRIMARY KEY, dati TEXT NOT NULL, versione INTEGER NOT NULL, aggiornato TEXT)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS storico (versione INTEGER PRIMARY KEY, dati TEXT NOT NULL, salvato TEXT)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS foto (k TEXT PRIMARY KEY, mime TEXT NOT NULL, b64 TEXT NOT NULL, creato TEXT)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT)"),
    ]);
    pronto = true;
  }
  return env.DB;
}
export const json = (dati, status = 200) => Response.json(dati, { status, headers: { "cache-control": "no-store" } });
