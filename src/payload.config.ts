import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Users } from './collections/Users'
import { Rooms } from './collections/Rooms'
import { Participants } from './collections/Participants'
import { SantaNotes } from './collections/SantaNotes'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const mongoURL =
  process.env.DATABASE_URL ||
  process.env.MONGODB_URI ||
  process.env.MONGO_URI ||
  process.env.MONGO_URL ||
  process.env.HUSHHOLLY_MONGODB_URI ||
  process.env.HUSHHOLLY_MONGO_URI ||
  Object.entries(process.env).find(
    ([, value]) =>
      typeof value === 'string' &&
      (value.startsWith('mongodb://') || value.startsWith('mongodb+srv://')),
  )?.[1] ||
  ''

export default buildConfig({
  admin: {
    user: Admins.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Admins, Users, Rooms, Participants, SantaNotes],
  db: mongooseAdapter({
    url: mongoURL,
  }),
  editor: lexicalEditor(),
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
