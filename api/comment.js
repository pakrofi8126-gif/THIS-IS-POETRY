/**
 * Optional Serverless Proxy (/api/comment) for Vercel / Netlify
 * -------------------------------------------------------------
 * Use this if you want ZERO email addresses or API keys in client-side config.js.
 * Set environment variables on your host:
 *   RESEND_API_KEY=re_...
 *   AUTHOR_EMAIL=you@example.com
 *   MAIL_FROM=whispers@yourdomain.com
 * And set `deliveryProvider: "serverless"` in config.js / Admin Studio.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { poemTitle, poemUrl, quote, author, replyEmail, message } = req.body || {};
  if (!poemTitle || !author || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.AUTHOR_EMAIL;
  const fromEmail = process.env.MAIL_FROM || "onboarding@resend.dev";

  if (!apiKey || !toEmail) {
    return res.status(500).json({ error: "Server mail environment variables not configured" });
  }

  const textBody = [
    `Poem: ${poemTitle}`,
    `Link: ${poemUrl || ""}`,
    quote ? `Quoted Stanza: "${quote}"` : "",
    `Reader: ${author}${replyEmail ? ` (${replyEmail})` : ""}`,
    "",
    message
  ]
    .filter(Boolean)
    .join("\n");

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      reply_to: replyEmail || undefined,
      subject: `[THIS IS POETRY] Whisper on "${poemTitle}" — ${author}`,
      text: textBody
    })
  });

  if (!r.ok) {
    return res.status(502).json({ error: "Upstream email provider failed" });
  }

  return res.status(200).json({ ok: true });
}
