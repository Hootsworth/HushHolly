import { execFileSync } from 'node:child_process'
import path from 'node:path'

if (process.env.SKIP_DB_SYNC === '1') {
  console.log('[vercel-db] SKIP_DB_SYNC=1; skipping database migrations.')
  process.exit(0)
}

const hasPostgresURL = Object.values(process.env).some(
  (value) =>
    typeof value === 'string' &&
    (value.startsWith('postgres://') || value.startsWith('postgresql://')),
)

if (!hasPostgresURL) {
  console.log('[vercel-db] No Postgres URL configured; skipping database migrations.')
  process.exit(0)
}

const payloadBin = path.resolve(
  process.cwd(),
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'payload.cmd' : 'payload',
)

console.log('[vercel-db] Running Payload Postgres migrations...')
execFileSync(payloadBin, ['migrate'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PAYLOAD_DB_MIGRATE: 'true',
  },
})
