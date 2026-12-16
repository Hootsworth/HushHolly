import 'server-only'

import type { Theme } from './exchange'

type DrawEmailRecipient = {
  email: string
  displayName: string
}

type SendDrawEmailsInput = {
  roomId: string
  roomName: string
  theme: Theme
  exchangeDate: string | null
  budget: number | null
  recipients: DrawEmailRecipient[]
}

const themeAccent: Record<Theme, string> = {
  sleigh: '#bf1f26',
  cabin: '#17624e',
  snow: '#305a8c',
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function resolveBaseUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000')
  return raw.replace(/\/+$/, '')
}

function formatDetails(exchangeDate: string | null, budget: number | null) {
  const parts: string[] = []
  if (exchangeDate) {
    const formatted = new Date(exchangeDate).toLocaleDateString('en-US', {
      dateStyle: 'long',
      timeZone: 'UTC',
    })
    parts.push(`Exchange date: ${formatted}`)
  }
  if (budget !== null) {
    parts.push(`Budget: $${budget}`)
  }
  return parts
}

function parseSender(raw: string): { name: string; email: string } {
  const match = /^(.+?)\s*<([^>]+)>$/.exec(raw.trim())
  if (match) {
    return {
      name: match[1].trim().replace(/^["']|["']$/g, '') || 'Hush Holly',
      email: match[2].trim(),
    }
  }
  return { name: 'Hush Holly', email: raw.trim() }
}

function buildMessageBody(params: {
  displayName: string
  roomName: string
  revealUrl: string
  accent: string
  details: string[]
}) {
  const { displayName, roomName, revealUrl, accent, details } = params
  const safeRoomName = escapeHtml(roomName)
  const safeUrl = escapeHtml(revealUrl)
  const safeName = escapeHtml(displayName)
  const detailsHtml = details.length
    ? `<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#584944;">${details.map(escapeHtml).join(' &nbsp;&middot;&nbsp; ')}</p>`
    : ''

  const htmlContent = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background-color:#fffbf3;color:#2b1d19;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background-color:#ffffff;border:1px solid #dccdc1;">
      <tr>
        <td style="height:6px;background-color:${accent};font-size:0;line-height:0;">&nbsp;</td>
      </tr>
      <tr>
        <td style="padding:36px 32px 32px;text-align:center;">
          <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${accent};">Hush Holly</p>
          <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.15;font-weight:500;color:#2b1d19;">
            Names have been drawn for <em style="color:${accent};">${safeRoomName}</em>
          </h1>
          <p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#584944;">
            Hello ${safeName}, your Secret Santa match is sealed and waiting for you. Sign in if needed to break the wax seal and view their wishlist.
          </p>
          ${detailsHtml}
          <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px auto 22px;">
            <tr>
              <td style="border-radius:5px;background-color:${accent};">
                <a href="${safeUrl}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                  Open your secret envelope &rarr;
                </a>
              </td>
            </tr>
          </table>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#584944;word-break:break-all;">
            Or open this link in your browser:<br />
            <a href="${safeUrl}" style="color:${accent};text-decoration:underline;">${safeUrl}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 32px;border-top:1px solid #dccdc1;background-color:#fffbf3;text-align:center;font-size:12px;color:#584944;">
          For your eyes only — keep the surprise!
        </td>
      </tr>
    </table>
  </body>
</html>`

  const textContent = [
    `Hush Holly — ${roomName}`,
    '',
    `Hello ${displayName},`,
    '',
    `Names have been drawn for ${roomName}! Your Secret Santa match is ready.`,
    ...(details.length ? ['', ...details] : []),
    '',
    'Open your secret envelope (you may be asked to sign in):',
    revealUrl,
    '',
    'For your eyes only — keep the surprise!',
  ].join('\n')

  return { htmlContent, textContent }
}

export async function sendDrawEmails({
  roomId,
  roomName,
  theme,
  exchangeDate,
  budget,
  recipients,
}: SendDrawEmailsInput): Promise<{ sent: number; skipped: boolean; error?: string }> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey || recipients.length === 0) {
    if (!apiKey) {
      console.warn('[email] BREVO_API_KEY is not set; skipping draw notification emails.')
    }
    return {
      sent: 0,
      skipped: true,
      error: !apiKey ? 'Email sending is not configured yet.' : 'No participant emails found.',
    }
  }

  const sender = parseSender(process.env.BREVO_FROM_EMAIL || 'Hush Holly <info@singulr.tech>')
  const baseUrl = resolveBaseUrl()
  const revealUrl = `${baseUrl}/room/${encodeURIComponent(roomId)}?reveal=1`
  const accent = themeAccent[theme] ?? themeAccent.sleigh
  const details = formatDetails(exchangeDate, budget)
  const subject = `Names are drawn for ${roomName} — open your Secret Santa match`

  const fallbackBody = buildMessageBody({
    displayName: 'friend',
    roomName,
    revealUrl,
    accent,
    details,
  })

  const versions = recipients.map(({ email, displayName }) => {
    const body = buildMessageBody({
      displayName,
      roomName,
      revealUrl,
      accent,
      details,
    })
    return {
      to: [{ email, name: displayName }],
      htmlContent: body.htmlContent,
      textContent: body.textContent,
    }
  })

  let sent = 0
  let firstError: string | undefined

  for (let i = 0; i < versions.length; i += 500) {
    const chunk = versions.slice(i, i + 500)
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: {
          accept: 'application/json',
          'api-key': apiKey,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          sender,
          subject,
          htmlContent: fallbackBody.htmlContent,
          textContent: fallbackBody.textContent,
          messageVersions: chunk,
        }),
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null
        const message = body?.message || `Brevo returned HTTP ${response.status}.`
        console.error('[email] Brevo send failed:', response.status, message)
        firstError ??= message
      } else {
        sent += chunk.length
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not reach Brevo.'
      console.error('[email] Brevo request failed:', err)
      firstError ??= message
    }
  }

  return { sent, skipped: false, error: firstError }
}
