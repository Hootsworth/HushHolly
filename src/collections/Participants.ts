import type { Access, CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import { relationID } from '@/lib/ids'
import { webLink } from '@/lib/exchange'

const isAppUser = (user: unknown): user is { id: string | number; collection: string } =>
  Boolean(user && typeof user === 'object' && 'collection' in user && user.collection === 'users')

const roomMemberRead: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { 'room.members': { contains: req.user.id } }
}

const participantUpdate: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false

  const manageRoomID = req.context?.drawRoomID ?? req.context?.deleteRoomID
  if (manageRoomID) {
    const query: Where = {
      and: [
        { room: { equals: String(manageRoomID) } },
        { 'room.owner': { equals: req.user.id } },
      ],
    }
    return query
  }

  const query: Where = {
    and: [{ user: { equals: req.user.id } }, { 'room.members': { contains: req.user.id } }],
  }
  return query
}

const participantDelete: Access = ({ req }) => {
  if (!isAppUser(req.user) || typeof req.context?.deleteRoomID !== 'string') return false
  const query: Where = {
    and: [
      { room: { equals: req.context.deleteRoomID } },
      { 'room.owner': { equals: req.user.id } },
    ],
  }
  return query
}

export const Participants: CollectionConfig = {
  slug: 'participants',
  access: {
    admin: () => false,
    create: ({ req }) => isAppUser(req.user),
    delete: participantDelete,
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
          overrideAccess: false,
          user: req.user,
          req,
        })

        const memberIDs = Array.isArray(room.members) ? room.members.map(relationID) : []
        if (room.status !== 'open' || !memberIDs.includes(String(req.user.id))) {
          throw new APIError('You must join this room first.', 403)
        }

        const existing = await req.payload.find({
          collection: 'participants',
          where: {
            and: [{ room: { equals: roomID } }, { user: { equals: req.user.id } }],
          },
          limit: 1,
          depth: 0,
          overrideAccess: false,
          user: req.user,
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
      name: 'giftLinks',
      type: 'array',
      maxRows: 12,
      access: {
        create: () => false,
        update: ({ req }) => req.context.editWishlist === true,
        read: ({ req, doc }) =>
          isAppUser(req.user) &&
          (relationID(doc?.user) === req.user.id ||
            req.context.matchID === doc?.id ||
            req.context.roomSummary === true),
      },
      fields: [
        { name: 'key', type: 'text', required: true, maxLength: 50 },
        { name: 'title', type: 'text', required: true, maxLength: 100 },
        {
          name: 'link',
          type: 'text',
          required: true,
          maxLength: 2048,
          validate: (value: string | null | undefined) =>
            Boolean(value && webLink(value)) || 'Use an HTTPS product link.',
        },
        {
          name: 'image',
          type: 'text',
          maxLength: 2048,
          validate: (value: string | null | undefined) =>
            !value || Boolean(webLink(value)) || 'Use an HTTPS image link.',
        },
        { name: 'price', type: 'number', min: 0, max: 100000 },
      ],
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
        update: ({ req }) => Boolean(req.context?.drawRoomID || req.context?.deleteRoomID),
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
