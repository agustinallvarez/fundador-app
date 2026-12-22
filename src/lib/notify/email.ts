import "server-only";

// Transactional email through Resend's REST API (no SDK needed).
// Without RESEND_API_KEY we log instead, so local and demo runs never fail.
export async function sendEmail({ to, subject, text, html }: { to: string; subject: string; text: string; html?: string }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "fundador <hello@thefundador.com>";
  if (!key) {
    console.info(`[email:dry-run] to=${to} subject=${subject}`);
    return { ok: true, dryRun: true };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text, html: html ?? layout(subject, text) }),
  });
  return { ok: res.ok, dryRun: false };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Plain, light, high-contrast. Matches the app: Geist-ish stack, cobalt for the one action. */
export function layout(title: string, text: string, cta?: { label: string; url: string }) {
  const paras = text.split("\n").filter(Boolean).map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.45;color:#0b0b0d">${esc(p)}</p>`).join("");
  const button = cta
    ? `<a href="${esc(cta.url)}" style="display:inline-block;margin-top:8px;padding:14px 24px;border-radius:999px;background:#2433ff;color:#fff;text-decoration:none;font-size:15px">${esc(cta.label)}</a>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#fff;font-family:Geist,-apple-system,Segoe UI,sans-serif">
<div style="max-width:480px;margin:0 auto;padding:32px 24px">
<p style="margin:0 0 24px;font-family:ui-monospace,monospace;font-size:11px;color:#2433ff">fundador</p>
<h1 style="margin:0 0 16px;font-size:24px;font-weight:500;letter-spacing:-0.03em;color:#0b0b0d">${esc(title)}</h1>
${paras}${button}
<p style="margin:32px 0 0;font-family:ui-monospace,monospace;font-size:11px;color:#6b6b73">change what we send in inbox → settings.</p>
</div></body></html>`;
}
