import { randomInt } from 'node:crypto'

function shuffle(values: string[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}

// A random cycle keeps the usual unrestricted draw. With exclusions we need a
// perfect matching: several disjoint cycles may be the only legal solution.
export function draw(ids: string[], excluded: [string, string][]) {
  if (ids.length < 2 || new Set(ids).size !== ids.length) return null
  const order = shuffle([...ids])
  if (!excluded.length) return new Map(order.map((id, i) => [id, order[(i + 1) % order.length]]))
  const blocked = new Map(ids.map((id) => [id, new Set([id])]))
  for (const [a, b] of excluded) {
    if (!blocked.has(a) || !blocked.has(b) || a === b) return null
    blocked.get(a)!.add(b)
    blocked.get(b)!.add(a)
  }
  const choices = new Map(
    ids.map((id) => [id, shuffle(ids.filter((other) => !blocked.get(id)!.has(other)))]),
  )
  const taken = new Map<string, string>()
  function place(giver: string, seen: Set<string>): boolean {
    for (const recipient of choices.get(giver)!) {
      if (seen.has(recipient)) continue
      seen.add(recipient)
      const displaced = taken.get(recipient)
      if (!displaced || place(displaced, seen)) {
        taken.set(recipient, giver)
        return true
      }
    }
    return false
  }
  for (const id of order) if (!place(id, new Set())) return null
  return new Map([...taken].map(([recipient, giver]) => [giver, recipient]))
}
