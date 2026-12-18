import { postgresAdapter } from '@payloadcms/db-postgres'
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
import { createBrevoEmailAdapter } from './lib/brevo'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const isPostgresURL = (value: string | undefined): value is string =>
  typeof value === 'string' &&
  (value.startsWith('postgres://') || value.startsWith('postgresql://'))

const preferDirect =
  process.env.PAYLOAD_DB_PUSH === 'true' || process.env.PAYLOAD_DB_MIGRATE === 'true'

const envEntries = Object.entries(process.env)
const directPostgresURL =
  [
    process.env.DATABASE_URL_UNPOOLED,
    process.env.POSTGRES_URL_NON_POOLING,
    ...envEntries
      .filter(([key, value]) => /UNPOOLED|NON_POOLING/i.test(key) && isPostgresURL(value))
      .map(([, value]) => value),
  ].find(isPostgresURL) || ''

const pooledPostgresURL =
  [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    ...envEntries
      .filter(([key, value]) => !/UNPOOLED|NON_POOLING/i.test(key) && isPostgresURL(value))
      .map(([, value]) => value),
  ].find(isPostgresURL) || ''

const postgresURL = preferDirect
  ? directPostgresURL || pooledPostgresURL
  : pooledPostgresURL || directPostgresURL

export default buildConfig({
  admin: {
    user: Admins.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Admins, Users, Rooms, Participants, SantaNotes],
  db: postgresAdapter({
    idType: 'uuid',
    migrationDir: path.resolve(dirname, 'migrations'),
    pool: {
      connectionString: postgresURL,
      max: 5,
    },
    push: process.env.NODE_ENV !== 'production' || process.env.PAYLOAD_DB_PUSH === 'true',
  }),
  editor: lexicalEditor(),
  email: createBrevoEmailAdapter(),
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
