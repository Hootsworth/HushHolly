'use client'

import { useEffect, useState } from 'react'
import { ArrowIcon } from './Icons'

export default function Invitation({
  code,
  name,
  paused,
}: {
  code: string
  name: string
  paused: boolean
}) {
  const [status, setStatus] = useState('')
  const [fallback, setFallback] = useState('')
  const [canShare, setCanShare] = useState(false)
  useEffect(() => setCanShare(typeof navigator.share === 'function'), [])
  useEffect(() => {
    if (status) {
      const timer = setTimeout(() => setStatus(''), 2700)
      return () => clearTimeout(timer)
    }
  }, [status])
  if (paused)
    return (
      <p className="border-y border-dashed border-cherry/40 py-3 text-center text-sm text-muted">
        The host has paused invitations.
      </p>
    )
  async function share(action: 'code' | 'link' | 'share') {
    const url = new URL(`/#join=${code}`, window.location.origin).href
    const value = action === 'code' ? code : url
    setFallback('')
    try {
      if (action === 'share')
        await navigator.share({
          title: 'Hush Holly',
          text: `Join ${name} for Secret Santa on Hush Holly!`,
          url,
        })
      else {
        await navigator.clipboard.writeText(value)
        setStatus(action === 'code' ? 'Code copied!' : 'Link copied!')
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setFallback(value)
    }
  }
  return (
    <section className="border-y border-dashed border-cherry/50 py-4 text-center">
      <div className="grid justify-items-center gap-2">
        <div>
          <h2 className="caption">Invite code</h2>
          <code className="mt-1 block font-mono text-2xl font-bold tracking-[.14em] select-all sm:text-[26px]">
            {code}
          </code>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-bold text-cherry">
          <button
            className="flex min-h-10 items-center gap-1.5 rounded border border-cherry/35 px-3 hover:bg-cherry/5"
            onClick={() => share('link')}
          >
            <svg
              aria-hidden="true"
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2" />
            </svg>
            Copy link
          </button>
          <button className="ink-link min-h-10" onClick={() => share('code')}>
            Copy code
          </button>
          {canShare && (
            <button className="ink-link flex min-h-10 items-center" onClick={() => share('share')}>
              Share <ArrowIcon className="size-4 -rotate-45" />
            </button>
          )}
        </div>
      </div>
      <div aria-live="polite" className="text-sm font-semibold text-cherry">
        {status}
      </div>
      {fallback && (
        <label className="mt-2 block text-sm">
          Select and copy your invitation
          <input
            className="field mt-1"
            readOnly
            onFocus={(e) => e.currentTarget.select()}
            value={fallback}
          />
        </label>
      )}
    </section>
  )
}
