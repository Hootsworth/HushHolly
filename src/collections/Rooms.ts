import { randomBytes } from 'node:crypto'
import type { Access, CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import { relationID, relationIDs } from '@/lib/ids'
import { draw } from '@/lib/draw'
import { exclusions, themes } from '@/lib/exchange'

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
      async ({ data, operation, originalDoc, req }) => {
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
          if (
            originalDoc.status !== 'open' ||
            originalDoc.invitesClosed ||
            originalDoc.code !== req.context.joinRoomCode
          ) {
            throw new APIError('Invitations are closed.', 409)
          }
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

        const roomID = String(originalDoc.id)
        const managing = req.context.manageRoomID === roomID
        const drawing = req.context.drawRoomID === roomID
        if (!managing && !drawing) return data
        if (relationID(originalDoc.owner) !== req.user.id) throw new APIError('Host only.', 403)
        if (originalDoc.status !== 'open') {
          if (drawing || req.context.removeID || req.context.editInvites)
            throw new APIError('Names have already been drawn.', 409)
          delete data.exclusions
          delete data.invitesClosed
          return data
        }
        const memberIDs = relationIDs(originalDoc.members)
        const participants = await req.payload.find({
          collection: 'participants',
          req,
          overrideAccess: false,
          user: req.user,
          depth: 0,
          where: { room: { equals: roomID } },
          pagination: false,
        })
        const active = participants.docs.filter((p) => memberIDs.includes(relationID(p.user)))
        if (managing) {
          if (req.context.removeID) {
            const person = active.find((p) => p.id === req.context.removeID)
            if (!person || relationID(person.user) === req.user.id)
              throw new APIError('Invalid participant.', 400)
            data.members = memberIDs.filter((id) => id !== relationID(person.user))
            data.exclusions = (originalDoc.exclusions ?? []).filter(
              (pair: { first: unknown; second: unknown }) =>
                ![relationID(pair.first), relationID(pair.second)].includes(person.id),
            )
          } else if (data.exclusions) {
            const ids = new Set(active.map((p) => p.id))
            for (const pair of data.exclusions) {
              const a = relationID(pair.first),
                b = relationID(pair.second)
              if (a === b || !ids.has(a) || !ids.has(b))
                throw new APIError('Invalid restriction.', 400)
            }
          }
          return data
        }
        if (active.length !== memberIDs.length || active.length !== req.context.drawCount) {
          throw new APIError('The group changed. Refresh before drawing.', 409)
        }
        const matches = draw(
          active.map((p) => p.id),
          exclusions(originalDoc),
        )
        if (!matches)
          throw new APIError('No valid draw. Change the restrictions or invite more people.', 409)
        // Keep all assignments and the room status in the same Payload operation.
        for (const [id, assignedTo] of matches) {
          await req.payload.update({
            collection: 'participants',
            id,
            data: { assignedTo },
            req,
            user: req.user,
            overrideAccess: false,
            depth: 0,
            context: { drawRoomID: roomID },
          })
        }
        data.status = 'drawn'
        data.drawnAt = new Date().toISOString()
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
          overrideAccess: false,
          user: req.user,
          req,
        })

        return doc
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        if (!isAppUser(req.user)) return
        const roomID = String(id)
        const deleteContext = { deleteRoomID: roomID }
        const participants = await req.payload.find({
          collection: 'participants',
          req,
          overrideAccess: false,
          user: req.user,
          depth: 0,
          pagination: false,
          where: { room: { equals: roomID } },
        })
        const participantIDs = participants.docs.map((p) => p.id)
        if (!participantIDs.length) return
        await req.payload.update({
          collection: 'rooms',
          id: roomID,
          data: { exclusions: [] },
          req,
          overrideAccess: false,
          user: req.user,
          depth: 0,
          context: deleteContext,
        })
        if (participants.docs.some((p) => p.assignedTo)) {
          await req.payload.update({
            collection: 'participants',
            where: { room: { equals: roomID } },
            data: { assignedTo: null },
            req,
            overrideAccess: false,
            user: req.user,
            depth: 0,
            context: deleteContext,
          })
        }
        await req.payload.delete({
          collection: 'santa-notes',
          req,
          overrideAccess: false,
          user: req.user,
          depth: 0,
          context: deleteContext,
          where: { recipient: { in: participantIDs } },
        })
        await req.payload.delete({
          collection: 'participants',
          req,
          overrideAccess: false,
          user: req.user,
          depth: 0,
          context: deleteContext,
          where: { room: { equals: roomID } },
        })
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
        update: ({ req }) =>
          Boolean(req.context?.joinRoomCode || (req.context.manageRoomID && req.context.removeID)),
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
      name: 'theme',
      type: 'select',
      options: Object.entries(themes).map(([value, label]) => ({ value, label })),
      defaultValue: 'sleigh',
    },
    {
      name: 'invitesClosed',
      type: 'checkbox',
      access: { create: () => false, update: ({ req }) => Boolean(req.context.manageRoomID) },
    },
    {
      name: 'reminder',
      type: 'text',
      maxLength: 180,
      access: { create: () => false, update: ({ req }) => Boolean(req.context.manageRoomID) },
    },
    {
      name: 'exclusions',
      type: 'array',
      maxRows: 200,
      access: {
        create: () => false,
        update: ({ req }) => Boolean(req.context.manageRoomID || req.context.deleteRoomID),
        read: ({ req, doc }) => isAppUser(req.user) && relationID(doc?.owner) === req.user.id,
      },
      fields: [
        { name: 'first', type: 'relationship', relationTo: 'participants', required: true },
        { name: 'second', type: 'relationship', relationTo: 'participants', required: true },
      ],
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
