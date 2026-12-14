import Link from 'next/link'
import Image from 'next/image'
import { ArrowIcon } from '@/components/Icons'

export default function NotFound() {
  return (
    <main className="arrive mx-auto flex min-h-[90dvh] max-w-2xl flex-col items-center justify-center px-8 py-16 text-center">
      <Image
        src="/mailbox.webp"
        width={1280}
        height={680}
        alt=""
        className="mb-9 w-full max-w-85"
      />
      <p className="caption">Error 404</p>
      <h1 className="mt-3 font-display text-5xl font-medium tracking-tight">
        Lost in the <em className="text-cherry">mail</em>
      </h1>
      <p className="mt-4 text-muted">
        We couldn’t find that page. If you’re joining a room, check your invite code with the host.
      </p>
      <Link className="ink-link mt-6 flex items-center gap-2 font-semibold text-cherry" href="/">
        <ArrowIcon className="size-5 rotate-180" /> Back to Hush Holly
      </Link>
    </main>
  )
}
