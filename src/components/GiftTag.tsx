'use client'

import Image from 'next/image'
import { createPortal } from 'react-dom'
import type { Theme } from '@/lib/exchange'

export function GiftTag({ name, theme }: { name: string; theme: Theme }) {
  const tag = (
    <div
      data-theme={theme}
      className="mx-auto w-full max-w-[100mm] break-inside-avoid border border-dashed border-cherry p-2 text-center text-cherry"
    >
      <div className="border border-cherry px-4 py-5">
        <Image
          alt=""
          width={940}
          height={314}
          loading="eager"
          src={`/${theme}.webp`}
          className="mx-auto mb-2 w-52"
        />
        <span className="caption">A little gift for</span>
        <p className="my-2 font-display text-4xl tracking-tight wrap-anywhere italic">{name}</p>
        <p className="font-display text-lg text-ink">From your Secret Santa</p>
      </div>
    </div>
  )
  return (
    <>
      <details className="text-center">
        <summary className="ink-link inline-flex items-center gap-2 text-sm font-bold text-cherry">
          <svg
            aria-hidden="true"
            className="size-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h2" />
          </svg>
          Printable gift tag
        </summary>
        <div className="arrive mt-3">{tag}</div>
        <button className="primary-button mt-4" onClick={() => window.print()}>
          Print gift tag
        </button>
      </details>
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="print-gift" className="hidden">
            {tag}
          </div>,
          document.body,
        )}
    </>
  )
}

export function Snowfall() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden text-cherry motion-reduce:hidden"
      aria-hidden="true"
    >
      {Array.from({ length: 32 }, (_, i) => (
        <svg
          key={i}
          className="absolute -top-6 animate-[snowfall_2.7s_ease-out_both]"
          style={{
            left: `${(i * 37) % 97}%`,
            width: 8 + ((i * 5) % 13),
            animationDelay: `${((i * 17) % 23) / 19}s`,
          }}
          viewBox="0 0 20 20"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          {i % 3 === 0 ? (
            <circle cx="10" cy="10" r="3" fill="currentColor" />
          ) : (
            <path d="M10 1v18M2 5l16 10M2 15l16-10M7 3l3 3 3-3M7 17l3-3 3 3" />
          )}
        </svg>
      ))}
    </div>
  )
}
