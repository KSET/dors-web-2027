interface MailContent {
  subject: string
  intro: string
  link: { href: string, label: string }
  outro: string
  bannerUrl: string
}

const FONT = 'font-family:Manrope,\'Segoe UI\',Helvetica,Arial,sans-serif'

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, character => ENTITIES[character]!)

// Email clients ignore most CSS, so this uses tables, inline styles and solid versions of the colors in speakers.css.
export function mailHtml(content: MailContent) {
  const subject = escapeHtml(content.subject)
  const intro = escapeHtml(content.intro)
  const outro = escapeHtml(content.outro)
  const label = escapeHtml(content.link.label)
  const href = escapeHtml(content.link.href)
  const bannerUrl = escapeHtml(content.bannerUrl)

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${subject}</title>
<style>
:root { color-scheme: dark; supported-color-schemes: dark; }
@media (max-width: 480px) {
  .content { padding: 32px 24px !important; }
  .heading { font-size: 22px !important; line-height: 30px !important; }
}
/* Gmail on iPhones inverts dark emails. It leaves gradients alone, and the blending inverts the content back. */
u + .body .page { background-image: linear-gradient(#00080e, #00080e); }
u + .body .screen { background: #000000; mix-blend-mode: screen; }
u + .body .difference { background: #000000; mix-blend-mode: difference; }
u + .body .fallback { color: #ffffff !important; text-decoration: underline !important; }
</style>
</head>
<body class="body" bgcolor="#00080e" style="margin:0;padding:0;background-color:#00080e;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${intro}</div>
<table class="page" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#00080e" style="background-color:#00080e">
<tr>
<td align="center">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
<tr>
<td style="${FONT};font-size:22px;line-height:30px;color:#ffffff">
<img src="${bannerUrl}" width="600" height="200" alt="DORS 2027, 6–7 April 2027, Faculty of Electrical Engineering and Computing" style="display:block;width:100%;max-width:600px;height:auto;border:0;${FONT};font-size:22px;line-height:30px;color:#ffffff">
</td>
</tr>
<tr>
<td class="content" align="left" style="padding:40px;${FONT};font-size:16px;line-height:24px;font-weight:500;color:#ffffff">
<div class="screen"><div class="difference">
<h1 class="heading" style="margin:0 0 16px;font-size:28px;line-height:38px;font-weight:500;color:#ffffff">${subject}</h1>
<p style="margin:0 0 32px">${intro}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0">
<tr>
<td align="center" bgcolor="#ffffff" style="background-color:#ffffff">
<a href="${href}" style="display:inline-block;padding:10px 24px;border:1px solid #ffffff;${FONT};font-size:16px;line-height:22px;font-weight:500;letter-spacing:-0.02em;color:#00080e;text-decoration:none">${label}</a>
</td>
</tr>
</table>
<p style="margin:32px 0 0">${outro}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:32px;border-top:1px solid #262d32">
<tr>
<td style="padding-top:24px;${FONT};font-size:14px;line-height:20px;color:#8c9194">
If the button does not work, open this link:<br>
<a class="fallback" href="${href}" style="color:#6cb2ff;text-decoration:none;word-break:break-all">${href}</a>
</td>
</tr>
</table>
</div></div>
</td>
</tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td>
</tr>
</table>
</body>
</html>
`
}
