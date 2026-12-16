import 'server-only'

import { Resend } from 'resend'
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

export async function sendDrawEmails({
  roomId,
  roomName,
  theme,
  exchangeDate,
  budget,
  recipients,
}: SendDrawEmailsInput): Promise<{ sent: number; skipped: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey || recipients.length === 0) {
    if (!apiKey) {
      console.warn('[email] RESEND_API_KEY is not set; skipping draw notification emails.')
    }
    return {
      sent: 0,
      skipped: true,
      error: !apiKey ? 'Email sending is not configured yet.' : 'No participant emails found.',
    }
  }

  const resend = new Resend(apiKey)
  const from = process.env.RESEND_FROM_EMAIL || 'Hush Holly <onboarding@resend.dev>'
  const baseUrl = resolveBaseUrl()
  const revealUrl = `${baseUrl}/room/${encodeURIComponent(roomId)}?reveal=1`
  const accent = themeAccent[theme] ?? themeAccent.sleigh
  const details = formatDetails(exchangeDate, budget)
  const safeRoomName = escapeHtml(roomName)
  const safeUrl = escapeHtml(revealUrl)

  const messages = recipients.map(({ email, displayName }) => {
    const safeName = escapeHtml(displayName)
    const detailsHtml = details.length
      ? `<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#584944;">${details.map(escapeHtml).join(' &nbsp;&middot;&nbsp; ')}</p>`
      : ''

    const html = `<!doctype html>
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

    const textLines = [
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
    ]

    return {
      from,
      to: [email],
      subject: `Names are drawn for ${roomName} — open your Secret Santa match`,
      html,
      text: textLines.join('\n'),
    }
  })

  let sent = 0
  let firstError: string | undefined
  for (let i = 0; i < messages.length; i += 100) {
    const batch = messages.slice(i, i + 100)
    const { data, error } = await resend.batch.send(batch)
    if (error) {
      console.error('[email] Failed to send Resend batch:', error)
      firstError ??= error.message || 'Could not send emails via Resend.'
    } else if (data?.data) {
      sent += data.data.length
    } else {
      sent += batch.length
    }
  }

  return { sent, skipped: false, error: firstError }
}
