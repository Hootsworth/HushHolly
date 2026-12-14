import type { Access, CollectionConfig } from 'payload'

const isAppUserField = ({ req }: { req: { user?: { collection?: string } | null } }) =>
  req.user?.collection === 'users'

const isSelf: Access = ({ req }) => {
  if (req.user?.collection !== 'users') return false
  return { id: { equals: req.user.id } }
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 60 * 60 * 24 * 14,
  },
  access: {
    admin: () => false,
    create: () => true,
    delete: isSelf,
    read: isSelf,
    update: isSelf,
  },
  admin: {
    hidden: true,
    useAsTitle: 'email',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      maxLength: 80,
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      access: {
        create: () => false,
        read: isAppUserField,
        update: () => false,
      },
    },
  ],
  versions: false,
}
