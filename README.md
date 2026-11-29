# Cartacadabra · gestionale

Gestionale del laboratorio, pubblicato su **Cloudflare Pages** dal branch `gestionale`.

- `sito/` — pagine statiche (gestionale `index.html`, foto in `img/`, `studio3d/`)
- `functions/api/` — API: `stato` (tutti i dati, database D1 `cartacadabra`), `foto` (foto caricate), `invia-email` (Proton SMTP)
- `wrangler.toml` — collegamento al database D1 (binding `DB`)

Segreti da impostare su Cloudflare (Settings → Variables and Secrets): `SMTP_USER`, `SMTP_PASS`.
