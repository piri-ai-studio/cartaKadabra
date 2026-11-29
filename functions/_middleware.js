// Protezione semplice con password per tutto il gestionale (pagine, API e foto).
// Si attiva solo se su Cloudflare c'è il segreto APP_PASSWORD (Settings → Variables and Secrets).
// Il browser chiede utente e password: l'utente può essere qualsiasi nome, conta la password.
export async function onRequest({ request, env, next }) {
  const pass = env.APP_PASSWORD;
  if (!pass) return next();
  const h = request.headers.get("authorization") || "";
  if (h.startsWith("Basic ")) {
    let dec = ""; try { dec = atob(h.slice(6)); } catch {}
    const p = dec.slice(dec.indexOf(":") + 1);
    const a = new TextEncoder().encode(p), b = new TextEncoder().encode(pass);
    let diff = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0);
    if (!diff) return next();
  }
  return new Response("Accesso riservato a Cartacadabra", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Cartacadabra", charset="UTF-8"', "cache-control": "no-store" } });
}
