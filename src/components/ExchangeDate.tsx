'use client'

import { useState, useEffect } from 'react'
import { CalendarIcon } from './Icons'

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
function addReminder(date: string, name: string, id: string, advance: number) {
  const start = date.slice(0, 10).replaceAll('-', '')
  const summary = name
    .replaceAll('\\', '\\\\')
    .replaceAll(/[,;]/g, '\\$&')
    .replaceAll(/[\r\n]/g, ' ')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hush Holly//Gift exchange//EN',
    'BEGIN:VEVENT',
    `UID:${id}@hushholly`,
    `DTSTAMP:${new Date().toISOString().replaceAll(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${start}T100000`,
    `DTEND:${start}T110000`,
    `SUMMARY:Secret Santa reminder: ${summary}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Remember your Secret Santa gift',
    advance ? `TRIGGER:-P${advance}D` : 'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
  const url = URL.createObjectURL(
    new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'hush-holly-reminder.ics'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function Reminder({ date, name, id }: { date: string; name: string; id: string }) {
  const days = useDays(date)
  const [advance, setAdvance] = useState(1)
  if (days === null || days < 0) return null
  const today = days === 0
  const options = [1, 3, 7].filter((n) => n <= days)
  const selected = options.includes(advance) ? advance : 0
  return (
    <details className="group text-sm text-cherry">
      <summary className="flex min-h-10 flex-wrap items-center gap-2 font-bold">
        <CalendarIcon className="size-4" />
        {countdown(days)} <span className="border-b border-cherry/50 font-medium">Remind me</span>
      </summary>
      <div className="arrive mt-3 border-l-2 border-cherry/40 pl-4 text-muted">
        <p>Import a 10 am reminder into your calendar, in your local time.</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {!today && (
            <select
              className="field w-auto"
              aria-label="Alert time"
              value={selected}
              onChange={(e) => setAdvance(Number(e.target.value))}
            >
              {options.map((n) => (
                <option key={n} value={n}>
                  {n} day{n === 1 ? '' : 's'} before
                </option>
              ))}
              <option value="0">On the day</option>
            </select>
          )}
          <button
            className="ink-link font-bold text-cherry"
            onClick={() => addReminder(date, name, id, selected)}
          >
            Download calendar reminder
          </button>
        </div>
      </div>
    </details>
  )
}
