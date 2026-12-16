# THIS IS POETRY — Privilege The Poet

Personal poetry anthology web experience with time-based & custom themes, quote-link sharing, downloadable PNG quote cards, direct-to-author poem comments, a reading-cat companion, and a separate passcode-gated Admin Studio (`admin.html`).

## Structure
- `index.html`, `styles.css`, `app.js`, `mascot.js` — Visitor-only anthology experience
- `admin.html`, `admin.js` — Private author publishing desk & mail configuration
- `poems.js` — Poetry catalog (every poem automatically carries `© Privilege The Poet.`)
- `config.js` — Runtime mail routing, theme hours, and SHA-256 admin passcode hash
- `api/comment.js` — Optional serverless proxy (Resend) for keeping keys strictly in server environment variables

## Themes
1. **Parchment** (`#E3DACB`) — Daylight default (`06:00–17:59`)
2. **Nocturne** (`#081E35`) — Night default (`18:00–05:59`)
3. **Bordo** (`#6C151E`) — Bordo Velvet with Bull backdrop
4. **Green** (`#0F3D3A`) — Emerald Nebula backdrop
5. **Cream** (`#F5DABF`) — Warm Cream Salon
