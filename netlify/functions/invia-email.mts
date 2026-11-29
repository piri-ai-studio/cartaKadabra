import type { Config } from "@netlify/functions"
import nodemailer from "nodemailer"

// Manda una email con un PDF allegato dalla casella Proton di Cartacadabra.
// Variabili d'ambiente (Netlify → Project configuration → Environment variables, scope Functions):
//   SMTP_USER  indirizzo Proton su dominio proprio (es. info@cartacadabra.it)
//   SMTP_PASS  token SMTP generato in Proton (Impostazioni → IMAP/SMTP → Token SMTP)
//   SMTP_FROM  facoltativo, nome mittente, default "Cartacadabra <SMTP_USER>"
//   APP_KEY    facoltativo: se impostato, la richiesta deve avere l'header x-app-key uguale

const emailOk = (s: unknown) => typeof s === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

export default async (req: Request) => {
  if (req.method !== "POST") return Response.json({ errore: "Usa POST" }, { status: 405 })
  const user = Netlify.env.get("SMTP_USER"), pass = Netlify.env.get("SMTP_PASS")
  if (!user || !pass) return Response.json({ errore: "Invio non ancora attivo: manca il token SMTP di Proton su Netlify" }, { status: 503 })
  const key = Netlify.env.get("APP_KEY")
  if (key && req.headers.get("x-app-key") !== key) return Response.json({ errore: "Non autorizzato" }, { status: 401 })

  let b: { to?: string; subject?: string; text?: string; filename?: string; pdf?: string }
  try { b = await req.json() } catch { return Response.json({ errore: "Richiesta non valida" }, { status: 400 }) }
  if (!emailOk(b.to)) return Response.json({ errore: "Email del cliente non valida" }, { status: 400 })
  if (!b.pdf || typeof b.pdf !== "string") return Response.json({ errore: "Manca il PDF" }, { status: 400 })

  const tx = nodemailer.createTransport({
    host: Netlify.env.get("SMTP_HOST") || "smtp.protonmail.ch",
    port: Number(Netlify.env.get("SMTP_PORT") || 587),
    secure: false, requireTLS: true,
    auth: { user, pass },
  })
  try {
    const info = await tx.sendMail({
      from: Netlify.env.get("SMTP_FROM") || `Cartacadabra <${user}>`,
      to: b.to,
      bcc: user, // copia a noi: resta anche nella casella Proton
      subject: String(b.subject || "Cartacadabra").slice(0, 200),
      text: String(b.text || "").slice(0, 10000),
      attachments: [{ filename: String(b.filename || "Cartacadabra.pdf").replace(/[\r\n"]/g, ""), content: b.pdf, encoding: "base64", contentType: "application/pdf" }],
    })
    return Response.json({ ok: true, id: info.messageId })
  } catch (e) {
    console.error(e)
    return Response.json({ errore: "Proton ha rifiutato l'invio: controlla indirizzo e token SMTP" }, { status: 502 })
  }
}

export const config: Config = {
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
}
