import config from '@payload-config'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { getCurrentUser } from '@/lib/app-auth'
import type { Participant, SantaNote } from '@/payload-types'
import { exclusions, type Mail } from '@/lib/exchange'
import { relationID, relationIDs } from '@/lib/ids'
import Masthead from '@/components/Masthead'
import RoomExperience from '@/components/RoomExperience'
import { ArrowIcon } from '@/components/Icons'

function giftNotes(person: Participant, notes: SantaNote[]) {
  const mail: Mail = { questions: [], reactions: {} }
  for (const note of notes) {
    if (relationID(note.recipient) !== person.id) continue
    if (note.kind === 'question' && note.question)
      mail.questions.push({ id: note.id, question: note.question, answer: note.answer || '' })
    if (note.kind === 'reaction' && note.item && note.reaction) {
      if (note.reaction === 'clear') delete mail.reactions[note.item]
      else mail.reactions[note.item] = note.reaction
    }
  }
  return {
    wishes: person.wishes || '',
    favorites: person.favorites || '',
    avoid: person.avoid || '',
    mail,
    links: (person.giftLinks ?? []).map(({ key, title, price, image, link }) => ({
      key,
      title,
      price: price ?? null,
      image: image || '',
      link,
    })),
  }
}

export default async function RoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ reveal?: string }>
}) {
  const { id } = await params
  const { reveal } = await searchParams
  const user = await getCurrentUser()
  if (!user) {
    redirect(`/?next=${encodeURIComponent(`/room/${id}${reveal === '1' ? '?reveal=1' : ''}`)}`)
  }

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
        depth: 0,
        pagination: false,
        context: { roomSummary: true },
        overrideAccess: false,
        sort: 'createdAt',
        user,
        where: { room: { equals: id } },
      }),
    ])

    const members = new Set(relationIDs(room.members))
    const active = participantsResult.docs.filter((p) => members.has(relationID(p.user)))
    const me = active.find((p) => relationID(p.user) === user.id)
    const target =
      room.status === 'drawn' && me ? active.find((p) => p.id === relationID(me.assignedTo)) : null
    const notes = target
      ? (
          await payload.find({
            collection: 'santa-notes',
            depth: 0,
            sort: 'createdAt',
            user,
            overrideAccess: false,
            pagination: false,
            context: { mailRoomID: room.id },
            where: { recipient: { in: [me!.id, target.id] } },
          })
        ).docs
      : []
    const participants = active.map((person) => ({
      id: person.id,
      displayName: person.displayName,
      isCurrent: person === me,
      hasWishes: Boolean(
        person.wishes || person.favorites || person.avoid || person.giftLinks?.length,
      ),
      assignedTo:
        person === me && target
          ? { ...giftNotes(target, notes), displayName: target.displayName }
          : null,
      preferences:
        person === me ? { ...giftNotes(me, notes), deliveryNotes: me.deliveryNotes || '' } : null,
    }))

    return (
      <main>
        <Masthead>
          <Link className="ink-link flex items-center gap-2" href="/">
            <ArrowIcon className="size-4 rotate-180" /> All rooms
          </Link>
        </Masthead>
        <RoomExperience
          room={{
            theme: room.theme ?? 'sleigh',
            reminder: room.reminder || '',
            version: room.updatedAt,
            paused: Boolean(room.invitesClosed),
            exclusions: relationID(room.owner) === user.id ? exclusions(room) : [],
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
          autoReveal={reveal === '1'}
        />
      </main>
    )
  } catch {
    notFound()
  }
}
