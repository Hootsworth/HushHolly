import config from '@payload-config'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { getCurrentUser } from '@/lib/app-auth'
import { relationID } from '@/lib/ids'
import RoomExperience from '@/components/RoomExperience'
import { ArrowIcon, GiftIcon } from '@/components/Icons'

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) redirect('/')

  const { id } = await params
  const payload = await getPayload({ config })

  try {
    const [room, participantsResult] = await Promise.all([
      payload.findByID({
        collection: 'rooms',
        id,
        depth: 0,
        overrideAccess: false,
        user,
      }),
      payload.find({
        collection: 'participants',
        depth: 1,
        limit: 1000,
        overrideAccess: false,
        sort: 'createdAt',
        user,
        where: { room: { equals: id } },
      }),
    ])

    const participants = participantsResult.docs.map((participant) => {
      const assigned =
        participant.assignedTo && typeof participant.assignedTo === 'object'
          ? participant.assignedTo
          : null

      return {
        assignedTo: assigned
          ? {
              avoid: assigned.avoid || '',
              displayName: assigned.displayName,
              favorites: assigned.favorites || '',
              id: String(assigned.id),
              wishes: assigned.wishes || '',
            }
          : null,
        displayName: participant.displayName,
        hasWishes: Boolean(participant.wishes || participant.favorites),
        id: String(participant.id),
        isCurrent: relationID(participant.user) === String(user.id),
        preferences: {
          avoid: participant.avoid || '',
          deliveryNotes: participant.deliveryNotes || '',
          favorites: participant.favorites || '',
          wishes: participant.wishes || '',
        },
      }
    })

    return (
      <main className="paper-grid min-h-screen bg-[#f6f1e8] text-[#241e1b]">
        <header className="border-b-2 border-[#a92d27] bg-[#fffdf9]">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
            <Link className="flex items-center gap-3" href="/">
              <span className="grid size-9 place-items-center bg-[#a92d27] text-white">
                <GiftIcon className="size-5" />
              </span>
              <span className="font-display text-3xl font-normal">Mistle</span>
            </Link>
            <Link
              className="flex items-center gap-2 border-b border-[#241e1b] pb-1 text-xs font-bold uppercase tracking-[0.12em] text-[#241e1b] transition hover:text-[#a92d27]"
              href="/"
            >
              <ArrowIcon className="size-4 rotate-180" /> All rooms
            </Link>
          </div>
        </header>
        <RoomExperience
          room={{
            budget: room.budget ?? null,
            code: room.code,
            date: room.exchangeDate || null,
            id: String(room.id),
            isOwner: relationID(room.owner) === String(user.id),
            message: room.message || '',
            name: room.name,
            status: room.status,
          }}
          participants={participants}
        />
      </main>
    )
  } catch {
    notFound()
  }
}
