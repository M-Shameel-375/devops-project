/**
 * One branded layout for every mail: a navy header with the logo, the message, an optional
 * button and details table, and a footer saying why it was sent. Inline styles only, because
 * most mail apps ignore style sheets. Every value is escaped.
 */

export interface EmailContent {
  /** The short line many mail apps show after the subject. */
  preview: string;
  heading: string;
  paragraphs: string[];
  /** Label and value rows, for times, skills and so on. */
  details?: [string, string][];
  button?: { label: string; url: string };
  /** A quieter second link under the button, like "Add to Google Calendar". */
  secondary?: { label: string; url: string };
  /** Why they got this mail. */
  footer: string;
}

const NAVY = "#0b2648";
const BLUE = "#005da3";
const TEXT = "#1f2933";
const MUTED = "#5b6673";

const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

export function renderEmail(content: EmailContent) {
  const paragraphs = content.paragraphs.map((text) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${TEXT}">${escape(text)}</p>`).join("");
  const details = content.details?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;border-collapse:collapse;background:#f1f6fb;border-radius:10px">${content.details
        .map(([label, value]) => `<tr><td style="padding:10px 14px;font-size:13px;color:${MUTED};width:34%;vertical-align:top">${escape(label)}</td><td style="padding:10px 14px;font-size:14px;color:${TEXT};font-weight:600">${escape(value)}</td></tr>`)
        .join("")}</table>`
    : "";
  const button = content.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 14px"><tr><td style="border-radius:10px;background:${BLUE}"><a href="${escape(content.button.url)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">${escape(content.button.label)}</a></td></tr></table>`
    : "";
  const secondary = content.secondary ? `<p style="margin:0 0 14px;font-size:14px"><a href="${escape(content.secondary.url)}" style="color:${BLUE};font-weight:600">${escape(content.secondary.label)}</a></p>` : "";

  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#eef3f8;font-family:Segoe UI,Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${escape(content.preview)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:${NAVY};padding:18px 24px;font-size:19px;font-weight:800;color:#ffffff">📘 Skill<span style="color:#8cc8ff">Verse</span></td></tr>
<tr><td style="padding:28px 24px 8px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${TEXT}">${escape(content.heading)}</h1>
${paragraphs}${details}${button}${secondary}
</td></tr>
<tr><td style="padding:16px 24px 24px;border-top:1px solid #e5eaf0;font-size:12px;line-height:1.5;color:${MUTED}">${escape(content.footer)}</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    content.heading,
    "",
    ...content.paragraphs,
    ...(content.details?.length ? ["", ...content.details.map(([label, value]) => `${label}: ${value}`)] : []),
    ...(content.button ? ["", `${content.button.label}: ${content.button.url}`] : []),
    ...(content.secondary ? [`${content.secondary.label}: ${content.secondary.url}`] : []),
    "",
    "—",
    content.footer,
  ].join("\n");

  return { html, text };
}
