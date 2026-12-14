import config from '@payload-config'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { getCurrentUser } from '@/lib/app-auth'
import { relationID } from '@/lib/ids'
import Masthead from '@/components/Masthead'
import RoomExperience from '@/components/RoomExperience'
import { ArrowIcon } from '@/components/Icons'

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
      const isCurrent = relationID(participant.user) === user.id
      const assigned =
        isCurrent &&
        room.status === 'drawn' &&
        participant.assignedTo &&
        typeof participant.assignedTo === 'object'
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
        isCurrent,
        preferences: isCurrent
          ? {
              avoid: participant.avoid || '',
              deliveryNotes: participant.deliveryNotes || '',
              favorites: participant.favorites || '',
              wishes: participant.wishes || '',
            }
          : null,
      }
    })

    return (
      <main>
        <Masthead>
          <Link className="ink-link flex items-center gap-2" href="/">
            <ArrowIcon className="size-4 rotate-180" /> All rooms
          </Link>
        </Masthead>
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
