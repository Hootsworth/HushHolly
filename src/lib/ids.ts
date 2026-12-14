export function relationID(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value)
  }

  if (value && typeof value === 'object' && 'id' in value) {
    return String(value.id)
  }

  return ''
}

export function relationIDs(value: unknown): string[] {
  return Array.isArray(value) ? value.map(relationID).filter(Boolean) : []
}
