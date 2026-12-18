import type { PayloadEmailAdapter } from 'payload'

export function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function resolveBaseUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000')
  return raw.replace(/\/+$/, '')
}

export function parseSender(raw: string): { name: string; email: string } {
  const match = /^(.+?)\s*<([^>]+)>$/.exec(raw.trim())
  if (match) {
    return {
      name: match[1].trim().replace(/^["']|["']$/g, '') || 'Hush Holly',
      email: match[2].trim(),
    }
  }
  return { name: 'Hush Holly', email: raw.trim() }
}

function normalizeRecipients(to: string | string[]): { email: string }[] {
  const rawList = Array.isArray(to) ? to : to.split(',')
  const emails = rawList
    .map((entry) => parseSender(entry).email)
    .map((email) => email.trim())
    .filter((email) => email.includes('@'))
  return emails.map((email) => ({ email }))
}

export async function sendBrevoSingleEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string | string[]
  subject: string
  html?: string
  text?: string
}): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey) {
    throw new Error('BREVO_API_KEY is not configured.')
  }

  const recipientList = normalizeRecipients(to)
  if (recipientList.length === 0) {
    throw new Error('No valid recipient email address was provided.')
  }

  const sender = parseSender(process.env.BREVO_FROM_EMAIL || 'Hush Holly <info@singulr.tech>')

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
      to: recipientList,
      subject,
      ...(html ? { htmlContent: html } : {}),
      ...(text ? { textContent: text } : {}),
    }),
  })

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null
    const message = body?.message || `Brevo returned HTTP ${response.status}.`
    console.error('[email] Brevo send failed:', response.status, message)
    throw new Error(message)
  }
}

export function buildPasswordResetEmail({ name, resetUrl }: { name: string; resetUrl: string }): {
  html: string
  text: string
} {
  const accent = '#bf1f26'
  const safeName = escapeHtml(name || 'friend')
  const safeUrl = escapeHtml(resetUrl)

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
            Reset your <em style="color:${accent};">password</em>
          </h1>
          <p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#584944;">
            Hello ${safeName}, we received a request to choose a new password for your Hush Holly account.
          </p>
          <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px auto 22px;">
            <tr>
              <td style="border-radius:5px;background-color:${accent};">
                <a href="${safeUrl}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                  Choose a new password &rarr;
                </a>
              </td>
            </tr>
          </table>
          <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#584944;">
            This link stays active for 1 hour. If you didn&apos;t ask to reset your password, you can safely ignore this email.
          </p>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#584944;word-break:break-all;">
            Or open this link in your browser:<br />
            <a href="${safeUrl}" style="color:${accent};text-decoration:underline;">${safeUrl}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 32px;border-top:1px solid #dccdc1;background-color:#fffbf3;text-align:center;font-size:12px;color:#584944;">
          Sent from Hush Holly
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    'Hush Holly — Reset your password',
    '',
    `Hello ${name || 'friend'},`,
    '',
    'We received a request to choose a new password for your Hush Holly account.',
    '',
    'Open this link within 1 hour to choose a new password:',
    resetUrl,
    '',
    "If you didn't ask to reset your password, you can safely ignore this email.",
  ].join('\n')

  return { html, text }
}

export function buildPasswordResetOtpEmail({ name, code }: { name: string; code: string }): {
  html: string
  text: string
} {
  const accent = '#bf1f26'
  const safeName = escapeHtml(name || 'friend')
  const formattedCode = escapeHtml(`${code.slice(0, 3)} ${code.slice(3)}`)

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
            Your reset <em style="color:${accent};">code</em>
          </h1>
          <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#584944;">
            Hello ${safeName}, enter this 6-digit code in Hush Holly to choose a new password.
          </p>
          <div style="display:inline-block;margin:4px auto 24px;padding:18px 24px;background-color:#fffbf3;border:1px dashed #dccdc1;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:0.22em;color:${accent};">
            ${formattedCode}
          </div>
          <p style="margin:0;font-size:13px;line-height:1.5;color:#584944;">
            This code expires in 10 minutes. If you didn&apos;t ask to reset your password, you can safely ignore this email.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 32px;border-top:1px solid #dccdc1;background-color:#fffbf3;text-align:center;font-size:12px;color:#584944;">
          Sent from Hush Holly
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    'Hush Holly — Your password reset code',
    '',
    `Hello ${name || 'friend'},`,
    '',
    'Enter this 6-digit code in Hush Holly to choose a new password:',
    '',
    `${code.slice(0, 3)} ${code.slice(3)}`,
    '',
    'This code expires in 10 minutes.',
    "If you didn't ask to reset your password, you can safely ignore this email.",
  ].join('\n')

  return { html, text }
}

function extractAddressList(input: unknown): string[] {
  if (!input) return []
  const items = Array.isArray(input) ? input : [input]
  const results: string[] = []
  for (const item of items) {
    if (typeof item === 'string') {
      results.push(item)
    } else if (item && typeof item === 'object' && 'address' in item) {
      const address = (item as { address?: unknown }).address
      if (typeof address === 'string') results.push(address)
    }
  }
  return results
}

export function createBrevoEmailAdapter(): PayloadEmailAdapter {
  const sender = parseSender(process.env.BREVO_FROM_EMAIL || 'Hush Holly <info@singulr.tech>')
  return () => ({
    name: 'brevo',
    defaultFromAddress: sender.email,
    defaultFromName: sender.name,
    sendEmail: async (message) => {
      const to = extractAddressList(message.to)
      const subject = typeof message.subject === 'string' ? message.subject : 'Hush Holly'
      const html = typeof message.html === 'string' ? message.html : undefined
      const text = typeof message.text === 'string' ? message.text : undefined
      await sendBrevoSingleEmail({ to, subject, html, text })
    },
  })
}
