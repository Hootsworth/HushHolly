'use client'

import { useState, useEffect } from 'react'

function useDays(date: string) {
  const [days, setDays] = useState<number | null>(null)
  useEffect(() => {
    function update() {
      const now = new Date()
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
      setDays(Math.round((Date.parse(date.slice(0, 10)) - today) / 86400000))
    }
    update()
    const timer = setInterval(update, 60000)
    return () => clearInterval(timer)
  }, [date])
  return days
}
function countdown(days: number) {
  if (days < 0) return 'Exchange date passed'
  return days === 0 ? 'Exchange today' : days === 1 ? 'Exchange tomorrow' : `${days} days to go`
}
export function Countdown({ date }: { date: string }) {
  const days = useDays(date)
  return days === null ? null : (
    <span className="normal-case tracking-normal text-muted">{countdown(days)}</span>
  )
}
