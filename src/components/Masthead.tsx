import Link from 'next/link'
import type { ReactNode } from 'react'

export default function Masthead({ children }: { children: ReactNode }) {
  return (
    <header id="top">
      <div className="ribbon h-[7px]" />
      <div className="mx-auto flex min-h-19 w-[90%] max-w-[1250px] items-center justify-between border-b border-cherry/30 sm:min-h-[88px]">
        <Link
          href="/"
          className="group flex items-center gap-1.5 font-display text-[clamp(1.6rem,8vw,2rem)] leading-none font-semibold tracking-[-.065em] whitespace-nowrap text-cherry sm:gap-2 sm:text-[40px]"
        >
          <svg
            viewBox="0 0 54 48"
            className="w-[1.2em] transition-transform duration-300 group-hover:-rotate-12"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M27 18C16 3 7-1 4 6-4 20 6 24 23 22c-5 4-9 9-19 10l6 3-1 6c11-4 13-13 18-18-2 11 7 15 9 23l3-6 7 1c-3-8-14-11-15-19 20 5 27-4 20-16-5-9-15-1-24 12Zm-4 2C7 20 2 16 7 11c3-4 11 4 16 9Zm8 0C39 10 48 6 49 13c1 4-9 7-18 7Z"
            />
            <path
              d="M22 19q5-6 10 0l-1 4q-4 4-9 0Z"
              stroke="var(--color-paper)"
              strokeWidth="1.2"
            />
          </svg>
          Hush Holly
        </Link>
        <nav className="flex items-center gap-4 text-sm font-semibold whitespace-nowrap sm:gap-8 sm:text-[16px] md:gap-10">
          {children}
        </nav>
      </div>
    </header>
  )
}
