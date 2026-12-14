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
    <main className="paper-grid min-h-screen overflow-hidden bg-[#f6f1e8] text-[#241e1b]">
      <div className="absolute inset-x-0 top-0 h-1 bg-[#a92d27]" />
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-7 lg:px-10">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center border border-[#a92d27] bg-[#a92d27] text-white">
            <GiftIcon className="size-5" />
          </span>
          <span className="font-display text-3xl font-normal tracking-tight">Mistle</span>
        </div>
        <a
          className="hidden items-center gap-2 border-b border-[#241e1b] pb-1 text-xs font-bold uppercase tracking-[0.15em] text-[#241e1b] transition hover:text-[#a92d27] sm:flex"
          href="#how-it-works"
        >
          How it works <ArrowIcon className="size-4" />
        </a>
      </nav>

      <section className="relative mx-auto grid max-w-7xl gap-14 px-6 pb-20 pt-8 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-10 lg:pb-24 lg:pt-14">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 border-y border-[#a92d27] py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#a92d27]">
            <SparkleIcon className="size-4" />
            A small paper for big surprises
          </div>
          <h1 className="font-display text-[clamp(3.7rem,7vw,7rem)] leading-[0.86] font-normal tracking-[-0.05em] text-[#241e1b]">
            Give better.
            <span className="block italic text-[#a92d27]">Keep the secret.</span>
          </h1>
          <p className="mt-8 max-w-xl border-l-2 border-[#a92d27] pl-5 text-lg leading-8 text-[#5e5650] sm:text-xl">
            Bring your favorite people together, collect thoughtful wishlists, and draw names
            privately. No spreadsheets. No accidental reveals.
          </p>
          <div className="mt-9 flex flex-wrap gap-x-8 gap-y-4 border-t border-[#cbbfb2] pt-5 text-xs font-bold uppercase tracking-[0.1em] text-[#554d48]">
            <span className="flex items-center gap-2">
              <LockIcon className="size-4 text-[#a92d27]" /> Private matches
            </span>
            <span className="flex items-center gap-2">
              <UsersIcon className="size-4 text-[#a92d27]" /> Any group size
            </span>
            <span className="flex items-center gap-2">
              <GiftIcon className="size-4 text-[#a92d27]" /> Better gift ideas
            </span>
          </div>
        </div>

        <div className="relative">
          <AuthPanel />
        </div>
      </section>

      <section id="how-it-works" className="border-y-2 border-[#a92d27] bg-[#fffdf9]">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-14 md:grid-cols-3 lg:px-10">
          {[
            ['01', 'Create a room', 'Choose a date, budget, and invite your people.'],
            ['02', 'Share your wishes', 'Everyone adds ideas, favorites, and helpful notes.'],
            ['03', 'Draw in secret', 'Each person privately sees one name and their wishlist.'],
          ].map(([number, title, copy]) => (
            <article className="border-l-2 border-[#a92d27] pl-6" key={number}>
              <span className="font-mono text-xs font-bold text-[#a92d27]">{number}</span>
              <h2 className="mt-3 font-display text-2xl font-normal text-[#241e1b]">{title}</h2>
              <p className="mt-2 max-w-xs leading-7 text-[#665e58]">{copy}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
