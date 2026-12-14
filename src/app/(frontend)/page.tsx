import config from '@payload-config'
import { getPayload } from 'payload'
import { getCurrentUser } from '@/lib/app-auth'
import { relationID, relationIDs } from '@/lib/ids'
import Dashboard from '@/components/Dashboard'

export default async function HomePage() {
  const user = await getCurrentUser()
  if (!user) return <Dashboard viewer={null} />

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
      viewer={{
        name: user.name || 'Friend',
        rooms: rooms.docs.map((room) => ({
          theme: room.theme ?? 'sleigh',
          reminder: room.reminder ?? '',
          budget: room.budget ?? null,
          isOwner: relationID(room.owner) === user.id,
          date: room.exchangeDate || null,
          id: String(room.id),
          memberCount: relationIDs(room.members).length,
          name: room.name,
          status: room.status,
        })),
      }}
    />
  )
}
