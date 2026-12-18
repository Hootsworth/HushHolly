import { APIError, type CollectionConfig, type PayloadRequest, type Where } from 'payload'
import { relationID } from '@/lib/ids'
import { reactions } from '@/lib/exchange'

// Only the room server actions supply this context. Never store a sender on a
// note: the assignment already identifies who can ask and who can answer.
async function pair(req: PayloadRequest) {
  const room = req.context.mailRoomID
  if (req.user?.collection !== 'users' || typeof room !== 'string') return null
  const {
    docs: [self],
  } = await req.payload.find({
    collection: 'participants',
    req,
    user: req.user,
    overrideAccess: false,
    depth: 0,
    limit: 1,
    where: {
      and: [
        { user: { equals: req.user.id } },
        { room: { equals: room } },
        { 'room.status': { equals: 'drawn' } },
      ],
    },
  })
  if (!self || !self.assignedTo) return null
  return { self: self.id, target: relationID(self.assignedTo) }
}

export const SantaNotes: CollectionConfig = {
  slug: 'santa-notes',
  admin: { hidden: true },
  access: {
    admin: () => false,
    delete: async ({ req }) => {
      const roomID = req.context?.deleteRoomID
      if (req.user?.collection !== 'users' || typeof roomID !== 'string') return false
      const { totalDocs } = await req.payload.count({
        collection: 'rooms',
        req,
        overrideAccess: false,
        user: req.user,
        where: { and: [{ id: { equals: roomID } }, { owner: { equals: req.user.id } }] },
      })
      if (!totalDocs) return false
      const { docs } = await req.payload.find({
        collection: 'participants',
        req,
        overrideAccess: false,
        user: req.user,
        depth: 0,
        pagination: false,
        where: { room: { equals: roomID } },
      })
      const ids = docs.map((p) => p.id)
      return ids.length ? { recipient: { in: ids } } : false
    },
    read: async ({ req }) => {
      const ids = await pair(req)
      return ids ? { recipient: { in: [ids.self, ids.target] } } : false
    },
    create: ({ req }) => req.user?.collection === 'users' && Boolean(req.context.mailRoomID),
    update: async ({ req }) => {
      const ids = await pair(req)
      if (!ids) return false
      const query: Where = {
        and: [{ recipient: { equals: ids.self } }, { kind: { equals: 'question' } }],
      }
      return query
    },
  },
  hooks: {
    beforeValidate: [
      async ({ operation, data, originalDoc, req }) => {
        if (!data) throw new APIError('A note is required.', 400)
        if (operation === 'update') {
          if (originalDoc.answer || !data.answer?.trim())
            throw new APIError('This question has already been answered.', 409)
          return {
            ...data,
            recipient: relationID(originalDoc.recipient),
            kind: originalDoc.kind,
            question: originalDoc.question,
            answer: data.answer.trim(),
          }
        }
        const ids = await pair(req)
        if (!ids) throw new APIError('No match.', 403)
        const recipient = ids.target
        if (data.kind === 'question' && data.question?.trim()) {
          return { recipient, kind: 'question', question: data.question.trim() }
        }
        if (data.kind === 'reaction' && data.item && data.reaction) {
          const target = await req.payload.findByID({
            collection: 'participants',
            id: recipient,
            depth: 0,
            req,
            overrideAccess: false,
            user: req.user,
            context: { matchID: recipient },
          })
          if (
            relationID(target.room) !== req.context.mailRoomID ||
            !(data.item === 'wishes'
              ? target.wishes
              : target.giftLinks?.some((item) => item.key === data.item))
          )
            throw new APIError('Wishlist item unavailable.', 409)
          return { recipient, kind: 'reaction', item: data.item, reaction: data.reaction }
        }
        throw new APIError('Invalid note.', 400)
      },
    ],
  },
  fields: [
    {
      name: 'recipient',
      type: 'relationship',
      relationTo: 'participants',
      required: true,
      index: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'kind',
      type: 'select',
      options: ['question', 'reaction'],
      required: true,
      access: { update: () => false },
    },
    { name: 'item', type: 'text', maxLength: 50, access: { update: () => false } },
    {
      name: 'reaction',
      type: 'select',
      options: [...reactions, 'clear'],
      access: { update: () => false },
    },
    { name: 'question', type: 'textarea', maxLength: 400, access: { update: () => false } },
    { name: 'answer', type: 'textarea', maxLength: 400, access: { create: () => false } },
  ],
}
