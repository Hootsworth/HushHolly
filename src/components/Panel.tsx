'use client'

import Image from 'next/image'
import { useEffect, useRef, type ReactNode } from 'react'

export function PanelHeading({
  art,
  title,
  children,
}: {
  art: 'present' | 'wishlist' | 'invite'
  title: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="text-center">
      <div
        className="mx-auto mb-3 flex max-w-64 items-center justify-center gap-4"
        aria-hidden="true"
      >
        <span className="h-px flex-1 bg-cherry/35" />
        <Image
          src={`/${art}.webp`}
          width={84}
          height={84}
          alt=""
          className="size-16 transition-transform duration-300 hover:-rotate-6 sm:size-20"
        />
        <span className="h-px flex-1 bg-cherry/35" />
      </div>
      <h2 id="panel-title" className="panel-title wrap-anywhere">
        {title}
      </h2>
      {children && <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{children}</p>}
    </div>
  )
}

export default function Panel({
  children,
  onClose,
  busy = false,
  wide = false,
}: {
  children: ReactNode
  onClose: () => void
  busy?: boolean
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="panel-title"
      onCancel={(event) => (busy ? event.preventDefault() : onClose())}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onClose()
      }}
      className={`m-auto max-h-[94dvh] w-[92vw] overflow-y-auto overscroll-contain bg-paper text-ink shadow-[0_18px_80px_#2b100b40] backdrop:bg-[#30120e]/45 backdrop:backdrop-blur-[4px] ${wide ? 'max-w-2xl' : 'max-w-[490px]'}`}
    >
      <div className="ribbon h-2" />
      <div className="relative px-5 pt-6 pb-7 sm:px-10 sm:pb-9">
        <button
          aria-label="Close"
          disabled={busy}
          type="button"
          onClick={onClose}
          className="absolute top-2 right-2 grid size-10 place-items-center text-cherry transition-transform hover:rotate-90"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-6"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="m5 5 14 14M19 5 5 19" />
          </svg>
        </button>
        {children}
      </div>
    </dialog>
  )
}
