import config from '@payload-config'
import { getPayload } from 'payload'
import { getCurrentUser } from '@/lib/app-auth'
import { relationIDs } from '@/lib/ids'
import AuthPanel from '@/components/AuthPanel'
import Dashboard from '@/components/Dashboard'
import { ArrowIcon, GiftIcon, LockIcon, SparkleIcon, UsersIcon } from '@/components/Icons'

export default async function HomePage() {
  const user = await getCurrentUser()

  if (user) {
    const payload = await getPayload({ config })
    const rooms = await payload.find({
      collection: 'rooms',
      depth: 0,
      limit: 100,
      overrideAccess: false,
      sort: '-createdAt',
      user,
    })

    return (
      <Dashboard
        name={user.name || 'Friend'}
        rooms={rooms.docs.map((room) => ({
          code: room.code,
          date: room.exchangeDate || null,
          id: String(room.id),
          memberCount: relationIDs(room.members).length,
          name: room.name,
          status: room.status,
        }))}
      />
    )
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f1e7] text-[#18392f]">
      <div className="absolute inset-x-0 top-0 h-2 bg-[#c74332]" />
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-7 lg:px-10">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-[#c74332] text-white shadow-sm">
            <GiftIcon className="size-5" />
          </span>
          <span className="font-display text-2xl font-semibold tracking-tight">Mistle</span>
        </div>
        <a
          className="hidden items-center gap-2 text-sm font-semibold text-[#47665c] transition hover:text-[#c74332] sm:flex"
          href="#how-it-works"
        >
          How it works <ArrowIcon className="size-4" />
        </a>
      </nav>

      <section className="relative mx-auto grid max-w-7xl gap-12 px-6 pb-20 pt-8 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-10 lg:pb-28 lg:pt-16">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d7c9b5] bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#8d4d3d]">
            <SparkleIcon className="size-4" />
            Secret gifting, made simple
          </div>
          <h1 className="font-display text-[clamp(3.4rem,7vw,6.8rem)] leading-[0.88] font-semibold tracking-[-0.055em] text-[#173a30]">
            More magic.
            <span className="block text-[#c74332]">Less planning.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-8 text-[#597066] sm:text-xl">
            Bring your favorite people together, collect thoughtful wishlists, and draw names
            privately. No spreadsheets. No accidental reveals.
          </p>
          <div className="mt-9 flex flex-wrap gap-x-8 gap-y-4 text-sm font-semibold text-[#31574b]">
            <span className="flex items-center gap-2">
              <LockIcon className="size-4 text-[#c74332]" /> Private matches
            </span>
            <span className="flex items-center gap-2">
              <UsersIcon className="size-4 text-[#c74332]" /> Any group size
            </span>
            <span className="flex items-center gap-2">
              <GiftIcon className="size-4 text-[#c74332]" /> Better gift ideas
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-[#d9a84e]/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 size-72 rounded-full bg-[#c74332]/10 blur-3xl" />
          <AuthPanel />
        </div>
      </section>

      <section id="how-it-works" className="border-y border-[#ded1be] bg-[#efe5d6]/65">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-14 md:grid-cols-3 lg:px-10">
          {[
            ['01', 'Create a room', 'Choose a date, budget, and invite your people.'],
            ['02', 'Share your wishes', 'Everyone adds ideas, favorites, and helpful notes.'],
            ['03', 'Draw in secret', 'Each person privately sees one name and their wishlist.'],
          ].map(([number, title, copy]) => (
            <article className="border-l border-[#cdbda6] pl-6" key={number}>
              <span className="font-display text-sm font-semibold text-[#c74332]">{number}</span>
              <h2 className="mt-3 font-display text-2xl font-semibold text-[#18392f]">{title}</h2>
              <p className="mt-2 max-w-xs leading-7 text-[#65786f]">{copy}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
