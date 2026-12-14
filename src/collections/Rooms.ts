import { randomBytes } from 'node:crypto'
import type { Access, CollectionConfig, Where } from 'payload'
import { relationID, relationIDs } from '@/lib/ids'

const isAppUser = (
  user: unknown,
): user is { id: string | number; collection: string; name?: string } =>
  Boolean(user && typeof user === 'object' && 'collection' in user && user.collection === 'users')

const canReadRoom: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false

  const joinCode = req.context?.joinRoomCode
  if (typeof joinCode === 'string') {
    const query: Where = {
      or: [
        { code: { equals: joinCode } },
        { owner: { equals: req.user.id } },
        { members: { contains: req.user.id } },
      ],
    }
    return query
  }

  const query: Where = {
    or: [{ owner: { equals: req.user.id } }, { members: { contains: req.user.id } }],
  }
  return query
}

const canUpdateRoom: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false

  if (req.context?.drawRoomID) {
    const query: Where = { owner: { equals: req.user.id } }
    return query
  }

  const joinCode = req.context?.joinRoomCode
  if (typeof joinCode === 'string') {
    const query: Where = { code: { equals: joinCode } }
    return query
  }

  const query: Where = { owner: { equals: req.user.id } }
  return query
}

export const Rooms: CollectionConfig = {
  slug: 'rooms',
  access: {
    admin: () => false,
    create: ({ req }) => isAppUser(req.user),
    delete: ({ req }) => (isAppUser(req.user) ? { owner: { equals: req.user.id } } : false),
    read: canReadRoom,
    update: canUpdateRoom,
  },
  admin: {
    hidden: true,
    useAsTitle: 'name',
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, req }) => {
        if (operation === 'create' && data && !data.code) {
          data.code = randomBytes(5).toString('hex').toUpperCase()
        }
        if (operation === 'create' && data && isAppUser(req.user)) {
          data.owner = req.user.id
          data.members = [req.user.id]
          data.status = 'open'
        }
        return data
      },
    ],
    beforeChange: [
      ({ data, operation, originalDoc, req }) => {
        if (!isAppUser(req.user)) return data

        if (operation === 'create') {
          return {
            ...data,
            owner: req.user.id,
            members: [req.user.id],
            status: 'open',
          }
        }

        if (req.context?.joinRoomCode) {
          const members = new Set(relationIDs(originalDoc?.members))
          members.add(String(req.user.id))
          return {
            ...data,
            members: [...members],
            owner: originalDoc?.owner,
            status: originalDoc?.status,
            drawnAt: originalDoc?.drawnAt,
          }
        }

        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create' || !isAppUser(req.user)) return doc

        await req.payload.create({
          collection: 'participants',
          data: {
            displayName: req.user.name || 'Organizer',
            room: doc.id,
            user: req.user.id,
          },
          overrideAccess: true,
          req,
        })

        return doc
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      maxLength: 100,
    },
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: {
        create: () => false,
        update: () => false,
      },
    },
    {
      name: 'owner',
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
      name: 'members',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      required: true,
      index: true,
      access: {
        create: () => false,
        update: ({ req }) => Boolean(req.context?.joinRoomCode),
      },
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Collecting wishes', value: 'open' },
        { label: 'Names drawn', value: 'drawn' },
      ],
      defaultValue: 'open',
      required: true,
      access: {
        create: () => false,
        update: ({ req }) => Boolean(req.context?.drawRoomID),
      },
    },
    {
      name: 'exchangeDate',
      type: 'date',
    },
    {
      name: 'budget',
      type: 'number',
      min: 0,
      max: 100000,
    },
    {
      name: 'message',
      type: 'textarea',
      maxLength: 600,
    },
    {
      name: 'drawnAt',
      type: 'date',
      access: {
        create: () => false,
        update: ({ req }) => Boolean(req.context?.drawRoomID),
      },
    },
  ],
  indexes: [
    {
      fields: ['owner'],
    },
  ],
  timestamps: true,
}
