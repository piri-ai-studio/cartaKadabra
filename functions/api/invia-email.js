import { WorkerMailer } from "worker-mailer";
import { json } from "./_db.js";

// Manda una email con un PDF allegato dalla casella Proton di Cartacadabra (SMTP con STARTTLS).
// Variabili (Cloudflare → Workers & Pages → progetto → Settings → Variables and Secrets):
//   SMTP_USER  es. info@cartacadabra.it (indirizzo Proton su dominio proprio)
//   SMTP_PASS  token SMTP generato in Proton (Impostazioni → IMAP/SMTP → Token SMTP) — come Secret
const emailOk = s => typeof s === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export async function onRequestPost({ request, env }) {
  if (!env.SMTP_USER || !env.SMTP_PASS) return json({ errore: "Invio non ancora attivo: manca il token SMTP di Proton su Cloudflare" }, 503);
  let b; try { b = await request.json(); } catch { return json({ errore: "Richiesta non valida" }, 400); }
  if (!emailOk(b.to)) return json({ errore: "Email del cliente non valida" }, 400);
  if (!b.pdf || typeof b.pdf !== "string") return json({ errore: "Manca il PDF" }, 400);
  let mailer;
  try {
    mailer = await WorkerMailer.connect({
      host: env.SMTP_HOST || "smtp.protonmail.ch", port: Number(env.SMTP_PORT || 587),
      secure: false, startTls: true, authType: "plain",
      credentials: { username: env.SMTP_USER, password: env.SMTP_PASS },
    });
    await mailer.send({
      from: { name: "Cartacadabra", email: env.SMTP_USER },
      to: { email: b.to },
      bcc: { email: env.SMTP_USER }, // copia a noi: resta anche nella casella Proton
      subject: String(b.subject || "Cartacadabra").slice(0, 200),
      text: String(b.text || "").slice(0, 10000),
      attachments: [{ filename: String(b.filename || "Cartacadabra.pdf").replace(/[\r\n"]/g, ""), content: b.pdf, mimeType: "application/pdf" }],
    });
    return json({ ok: true });
  } catch (e) {
    return json({ errore: "Proton ha rifiutato l'invio: controlla indirizzo e token SMTP (" + String(e.message || e).slice(0, 120) + ")" }, 502);
  } finally { try { await mailer?.close(); } catch {} }
}
