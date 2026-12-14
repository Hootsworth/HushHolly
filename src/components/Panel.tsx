'use client'

import { useEffect, useRef, type ReactNode } from 'react'

export default function Panel({ children, onClose }: { children: ReactNode; onClose: () => void }) {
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
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto max-h-[92dvh] w-[min(92vw,490px)] bg-paper text-ink backdrop:bg-[#341f1d]/40"
    >
      <div className="ribbon h-2" />
      <div className="relative px-6 pt-12 pb-8 sm:px-10 sm:py-11">
        <button
          aria-label="Close"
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
