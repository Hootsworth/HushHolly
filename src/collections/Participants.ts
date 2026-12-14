import type { Access, CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import { relationID } from '@/lib/ids'

const isAppUser = (user: unknown): user is { id: string | number; collection: string } =>
  Boolean(user && typeof user === 'object' && 'collection' in user && user.collection === 'users')

const roomMemberRead: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { 'room.members': { contains: req.user.id } }
}

const participantUpdate: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false

  if (req.context?.drawRoomID) {
    const query: Where = { room: { equals: String(req.context.drawRoomID) } }
    return query
  }

  const query: Where = { user: { equals: req.user.id } }
  return query
}

export const Participants: CollectionConfig = {
  slug: 'participants',
  access: {
    admin: () => false,
    create: ({ req }) => isAppUser(req.user),
    delete: () => false,
    read: roomMemberRead,
    update: participantUpdate,
  },
  admin: {
    hidden: true,
    useAsTitle: 'displayName',
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (operation !== 'create' || !isAppUser(req.user) || !data) return data

        const roomID = relationID(data.room)
        if (!roomID) throw new APIError('A room is required.', 400)

        const room = await req.payload.findByID({
          collection: 'rooms',
          id: roomID,
          depth: 0,
          overrideAccess: true,
          req,
        })

        const memberIDs = Array.isArray(room.members) ? room.members.map(relationID) : []
        if (!memberIDs.includes(String(req.user.id))) {
          throw new APIError('You must join this room first.', 403)
        }

        const existing = await req.payload.find({
          collection: 'participants',
          where: {
            and: [{ room: { equals: roomID } }, { user: { equals: req.user.id } }],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        })

        if (existing.totalDocs > 0) {
          throw new APIError('You already joined this room.', 409)
        }

        return { ...data, user: req.user.id }
      },
    ],
  },
  fields: [
    {
      name: 'room',
      type: 'relationship',
      relationTo: 'rooms',
      required: true,
      index: true,
      access: {
        update: () => false,
      },
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: {
        create: () => false,
        update: () => false,
      },
    },
    {
      name: 'displayName',
      type: 'text',
      required: true,
      maxLength: 80,
    },
    {
      name: 'wishes',
      type: 'textarea',
      maxLength: 1200,
    },
    {
      name: 'favorites',
      type: 'textarea',
      maxLength: 800,
    },
    {
      name: 'avoid',
      type: 'textarea',
      maxLength: 800,
    },
    {
      name: 'deliveryNotes',
      type: 'textarea',
      maxLength: 500,
      access: {
        read: ({ req, doc }) =>
          isAppUser(req.user) && relationID(doc?.user) === String(req.user.id),
      },
    },
    {
      name: 'assignedTo',
      type: 'relationship',
      relationTo: 'participants',
      access: {
        create: () => false,
        read: ({ req, doc }) =>
          isAppUser(req.user) && relationID(doc?.user) === String(req.user.id),
        update: ({ req }) => Boolean(req.context?.drawRoomID),
      },
    },
  ],
  indexes: [
    {
      fields: ['room', 'user'],
      unique: true,
    },
  ],
  timestamps: true,
}
