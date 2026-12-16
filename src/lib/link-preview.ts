import 'server-only'

import dns from 'node:dns/promises'
import net from 'node:net'
import { webLink } from './exchange'

export type LinkPreviewResult =
  | { ok: true; title: string; image: string; price: number | null }
  | { ok: false; note: string }

const MAX_BYTES = 256 * 1024
const MAX_REDIRECTS = 3
const FETCH_TIMEOUT_MS = 5000
const FALLBACK_NOTE = "Couldn't read details from that page — you can fill them in manually."

function isPrivateIPv4(ip: string) {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true
  const [a, b] = parts
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a === 192 && b === 0 && parts[2] === 0) return true
  if (a === 198 && (b === 18 || b === 19)) return true
  if (a >= 224) return true
  return false
}

function isPrivateIP(ip: string) {
  const normalized = ip.toLowerCase()
  const version = net.isIP(normalized)
  if (version === 4) return isPrivateIPv4(normalized)
  if (version === 6) {
    if (normalized === '::' || normalized === '::1') return true
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true
    if (/^fe[89ab]/.test(normalized)) return true
    if (normalized.startsWith('::ffff:')) {
      return isPrivateIPv4(normalized.slice(7))
    }
    return false
  }
  return true
}

async function assertSafePublicHost(hostname: string) {
  const lower = hostname.toLowerCase()
  if (
    lower === 'localhost' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.localhost')
  ) {
    throw new Error('Blocked host')
  }
  if (net.isIP(lower)) {
    if (isPrivateIP(lower)) throw new Error('Blocked IP')
    return
  }
  const records = await dns.lookup(lower, { all: true })
  if (!records.length || records.some((entry) => isPrivateIP(entry.address))) {
    throw new Error('Blocked DNS target')
  }
}

function decodeHtmlEntities(input: string) {
  return input
    .replaceAll(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ''
    })
    .replaceAll(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ''
    })
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&apos;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&nbsp;', ' ')
}

function cleanText(raw: string, maxLen: number) {
  return decodeHtmlEntities(raw).replaceAll(/\s+/g, ' ').trim().slice(0, maxLen)
}

function parseAttributes(tag: string) {
  const attrs: Record<string, string> = {}
  const re = /([a-zA-Z_:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g
  for (const match of tag.matchAll(re)) {
    const key = match[1].toLowerCase()
    attrs[key] = match[2] ?? match[3] ?? match[4] ?? ''
  }
  return attrs
}

function extractMetaMap(html: string) {
  const map = new Map<string, string>()
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? []
  for (const tag of metaTags) {
    const attrs = parseAttributes(tag)
    const name = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase().trim()
    const content = attrs.content?.trim()
    if (name && content && !map.has(name)) {
      map.set(name, content)
    }
  }
  return map
}

function parsePriceValue(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 && raw <= 100000 ? Math.round(raw * 100) / 100 : null
  }
  if (typeof raw !== 'string') return null
  const normalized = raw.replaceAll(',', '').trim()
  const match = /(\d+(?:\.\d{1,2})?)/.exec(normalized)
  if (!match) return null
  const num = Number(match[1])
  return Number.isFinite(num) && num >= 0 && num <= 100000 ? Math.round(num * 100) / 100 : null
}

function extractProductFromJsonLd(html: string) {
  let title = ''
  let image = ''
  let price: number | null = null

  const scriptRe =
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi

  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) {
      node.forEach(visit)
      return
    }
    const record = node as Record<string, unknown>
    const rawType = record['@type']
    const types = Array.isArray(rawType) ? rawType : [rawType]
    const isProduct = types.some(
      (t) => typeof t === 'string' && t.toLowerCase().includes('product'),
    )
    if (isProduct) {
      if (!title && typeof record.name === 'string') {
        title = record.name
      }
      if (!image) {
        if (typeof record.image === 'string') image = record.image
        else if (Array.isArray(record.image) && typeof record.image[0] === 'string')
          image = record.image[0]
        else if (
          record.image &&
          typeof record.image === 'object' &&
          'url' in record.image &&
          typeof (record.image as Record<string, unknown>).url === 'string'
        ) {
          image = String((record.image as Record<string, unknown>).url)
        }
      }
      if (price === null && record.offers) {
        const offers = Array.isArray(record.offers) ? record.offers : [record.offers]
        for (const offer of offers) {
          if (offer && typeof offer === 'object') {
            const offerObj = offer as Record<string, unknown>
            const candidate = parsePriceValue(offerObj.price ?? offerObj.lowPrice)
            if (candidate !== null) {
              price = candidate
              break
            }
          }
        }
      }
    }
    if (record['@graph']) visit(record['@graph'])
  }

  for (const match of html.matchAll(scriptRe)) {
    const rawJson = match[1]?.trim()
    if (!rawJson) continue
    try {
      visit(JSON.parse(rawJson))
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  return { title, image, price }
}

async function readHtmlPrefix(response: Response) {
  if (!response.body) return ''
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (total < MAX_BYTES) {
      const { done, value } = await reader.read()
      if (done || !value) break
      const remaining = MAX_BYTES - total
      const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value
      chunks.push(slice)
      total += slice.byteLength
      if (value.byteLength > remaining) break
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  return Buffer.concat(chunks).toString('utf8')
}

export async function fetchLinkPreview(rawUrl: string): Promise<LinkPreviewResult> {
  const safeInitial = webLink(rawUrl.trim())
  if (!safeInitial) {
    return { ok: false, note: 'Enter a valid HTTPS link first.' }
  }

  let currentUrl = safeInitial
  let response: Response | null = null

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const parsed = new URL(currentUrl)
      await assertSafePublicHost(parsed.hostname)

      const res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; HushHollyBot/1.0; +https://hushholly.vercel.app)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      })

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location')
        await res.body?.cancel().catch(() => {})
        if (!location || hop === MAX_REDIRECTS) {
          return { ok: false, note: FALLBACK_NOTE }
        }
        const resolved = new URL(location, currentUrl).href
        const safeNext = webLink(resolved)
        if (!safeNext) return { ok: false, note: FALLBACK_NOTE }
        currentUrl = safeNext
        continue
      }

      response = res
      break
    }

    if (!response || !response.ok) {
      return { ok: false, note: FALLBACK_NOTE }
    }

    const contentType = response.headers.get('content-type')?.toLowerCase() || ''
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      return { ok: false, note: FALLBACK_NOTE }
    }

    const html = await readHtmlPrefix(response)
    if (!html) return { ok: false, note: FALLBACK_NOTE }

    const meta = extractMetaMap(html)
    const ld = extractProductFromJsonLd(html)
    const titleTagMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)

    const rawTitle =
      meta.get('og:title') ||
      meta.get('twitter:title') ||
      ld.title ||
      titleTagMatch?.[1] ||
      ''
    const title = cleanText(rawTitle, 100)

    const rawImage =
      meta.get('og:image:secure_url') ||
      meta.get('og:image') ||
      meta.get('twitter:image') ||
      meta.get('twitter:image:src') ||
      ld.image ||
      ''
    let image = ''
    if (rawImage) {
      try {
        image = webLink(new URL(decodeHtmlEntities(rawImage.trim()), currentUrl).href)
      } catch {
        image = ''
      }
    }

    const rawPrice =
      meta.get('product:price:amount') ||
      meta.get('og:price:amount') ||
      meta.get('price') ||
      ''
    const price = parsePriceValue(rawPrice) ?? ld.price

    if (!title && !image && price === null) {
      return { ok: false, note: FALLBACK_NOTE }
    }

    return { ok: true, title, image, price }
  } catch {
    return { ok: false, note: FALLBACK_NOTE }
  }
}
