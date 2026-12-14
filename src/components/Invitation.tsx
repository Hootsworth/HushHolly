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
    <section className="border-y border-dashed border-cherry/50 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="caption">Invite code</h2>
          <code className="block text-lg font-bold tracking-wider select-all">{code}</code>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-cherry">
          <button className="ink-link" onClick={() => share('code')}>
            Copy code
          </button>
          <button className="ink-link" onClick={() => share('link')}>
            Copy link
          </button>
          {canShare && (
            <button className="ink-link flex items-center" onClick={() => share('share')}>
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
