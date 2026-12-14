import type { Room } from '@/payload-types'
import { relationID } from './ids'

export const themes = { sleigh: 'Candy cane', cabin: 'Evergreen', snow: 'Frost' } as const
export type Theme = keyof typeof themes
export type Pair = [string, string]
export const reactions = ['Love it', 'Great idea', 'Noted'] as const
export type Reaction = (typeof reactions)[number]
export type Mail = {
  questions: { id: string; question: string; answer: string }[]
  reactions: Record<string, Reaction>
}
export type Wish = { key: string; title: string; link: string; image: string; price: number | null }

export function exclusions(room: Room): Pair[] {
  return (room.exclusions || []).map((pair) => [relationID(pair.first), relationID(pair.second)])
}

export function webLink(input: string) {
  if (!input || input.length > 2048) return ''
  try {
    const url = new URL(input)
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname.includes('.')
      ? url.href
      : ''
  } catch {
    return ''
  }
}

export function readRoom(form: FormData) {
  const name = String(form.get('name') ?? '').trim()
  const message = String(form.get('message') ?? '').trim()
  const cost = String(form.get('budget') ?? '').trim()
  const budget = cost ? Number(cost) : null
  const day = String(form.get('exchangeDate') ?? '')
  const theme = String(form.get('theme') ?? 'sleigh')
  if (name.length < 3 || name.length > 100)
    throw new Error('Use 3–100 characters for the room name.')
  if (message.length > 600 || !Object.hasOwn(themes, theme))
    throw new Error('Check the note and room theme.')
  if (cost && (!/^\d+(\.\d{1,2})?$/.test(cost) || Number(cost) > 100000))
    throw new Error('Enter a budget from $0 to $100,000.')
  const exchangeDate = day ? `${day}T12:00:00.000Z` : null
  if (
    exchangeDate &&
    (!/^\d{4}-\d\d-\d\d$/.test(day) ||
      !Number.isFinite(Date.parse(exchangeDate)) ||
      new Date(exchangeDate).toISOString() !== exchangeDate)
  )
    throw new Error('Check the exchange date.')
  return { name, message, budget, exchangeDate, theme: theme as Theme }
}
