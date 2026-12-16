'use client'

import { useEffect, useRef, useState } from 'react'
import { LockIcon } from './Icons'

const HOLD_MS = 550
const OPEN_MS = 650

export default function MatchEnvelope({
  roomName,
  onUnwrap,
}: {
  roomName: string
  onUnwrap: () => void
}) {
  const [progress, setProgress] = useState(0)
  const [holding, setHolding] = useState(false)
  const [opening, setOpening] = useState(false)
  const rafRef = useRef<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const startRef = useRef<number>(0)
  const triggeredRef = useRef(false)

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [])

  function triggerOpen() {
    if (triggeredRef.current) return
    triggeredRef.current = true
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    setHolding(false)
    setProgress(1)

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      onUnwrap()
      return
    }

    setOpening(true)
    timerRef.current = setTimeout(() => {
      onUnwrap()
    }, OPEN_MS)
  }

  function startHold() {
    if (triggeredRef.current || opening) return
    setHolding(true)
    startRef.current = performance.now()
    const tick = (now: number) => {
      const next = Math.min(1, (now - startRef.current) / HOLD_MS)
      setProgress(next)
      if (next >= 1) {
        triggerOpen()
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  function endHold(shouldTap: boolean) {
    if (triggeredRef.current || opening) return
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    setHolding(false)
    if (shouldTap && performance.now() - startRef.current < 260) {
      triggerOpen()
    } else {
      setProgress(0)
    }
  }

  const radius = 38
  const circumference = 2 * Math.PI * radius

  return (
    <div className="arrive py-4 text-center sm:py-6">
      <p className="caption flex items-center justify-center gap-1.5">
        <LockIcon className="size-3.5" />
        For your eyes only
      </p>
      <h2 id="panel-title" className="panel-title mt-2">
        Your secret <em className="text-cherry">envelope</em>
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-muted">
        Make sure no one is peeking over your shoulder for{' '}
        <strong className="text-ink">{roomName}</strong>.
      </p>

      <div className="relative mx-auto mt-8 max-w-[340px] select-none [perspective:900px]">
        <div className="relative overflow-hidden border border-cherry/35 bg-paper bg-[url('/paper.svg')] pt-16 pb-10 shadow-[0_14px_34px_-18px_rgba(43,29,25,0.45)]">
          {/* Inner letter card */}
          <div
            className={`mx-auto w-[84%] border border-rule bg-white px-5 py-6 shadow-xs ${
              opening ? 'animate-[letter-rise_0.62s_cubic-bezier(0.2,0.8,0.2,1)_both]' : ''
            }`}
          >
            <p className="font-display text-xl text-cherry italic">Dear Santa…</p>
            <div className="mx-auto mt-3 h-px w-24 bg-cherry/25" />
            <p className="mt-3 text-xs tracking-[.12em] text-muted uppercase">Sealed assignment</p>
          </div>

          {/* Envelope side & bottom folds */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-22 border-t border-cherry/20 bg-paper/95 bg-[url('/paper.svg')]"
          />

          {/* Top 3D flap */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-28 origin-top border-b border-cherry/30 bg-[#fbf3e6] bg-[url('/paper.svg')] shadow-xs [transform-style:preserve-3d] ${
              opening ? 'animate-[flap-open_0.58s_cubic-bezier(0.2,0.8,0.2,1)_both]' : ''
            }`}
            style={{
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
            }}
          />

          {/* Centered wax seal button */}
          <div className="relative z-10 -mt-7 flex justify-center">
            <button
              type="button"
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.currentTarget.setPointerCapture(e.pointerId)
                startHold()
              }}
              onPointerUp={() => endHold(true)}
              onPointerCancel={() => endHold(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  triggerOpen()
                }
              }}
              aria-label="Break wax seal to reveal your match"
              className={`group relative grid size-22 place-items-center rounded-full bg-cherry text-paper shadow-[0_8px_18px_rgba(43,29,25,0.28)] ring-4 ring-paper transition-transform duration-150 focus-visible:outline-cherry ${
                holding ? 'scale-95' : 'hover:scale-105'
              } ${opening ? 'animate-[seal-break_0.45s_ease-out_both]' : ''}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 88 88"
                className="pointer-events-none absolute -inset-1.5 size-[96px] -rotate-90"
              >
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.18"
                  strokeWidth="3"
                  className="text-cherry"
                />
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - progress)}
                  className="text-cherry transition-[stroke-dashoffset] duration-75"
                />
              </svg>
              <span className="grid size-16 place-items-center rounded-full border border-paper/45">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-7 text-paper"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 10h16v10H4zM3 6h18v4H3zM12 6v14" />
                  <path d="M12 6H8.8a2.3 2.3 0 1 1 2.05-3.35C11.45 3.8 12 6 12 6ZM12 6h3.2a2.3 2.3 0 1 0-2.05-3.35C12.55 3.8 12 6 12 6Z" />
                </svg>
              </span>
            </button>
          </div>
        </div>
      </div>

      <p className="mt-5 text-sm font-medium text-muted">
        {opening
          ? 'Breaking the seal…'
          : holding
            ? 'Keep holding to break the seal…'
            : 'Tap or press and hold the wax seal to open'}
      </p>
    </div>
  )
}
