import 'server-only'

import { createRemoteJWKSet, jwtVerify } from 'jose'

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  ),
)

export async function verifyFirebaseIdToken(
  idToken: string,
): Promise<{ uid: string; email: string; name: string }> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim()
  if (!projectId) {
    throw new Error('NEXT_PUBLIC_FIREBASE_PROJECT_ID is not configured.')
  }

  const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  })

  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Missing Firebase user ID.')
  }
  if (typeof payload.email !== 'string' || !payload.email.includes('@')) {
    throw new Error('Google account email is missing.')
  }
  if (payload.email_verified !== true) {
    throw new Error('Google account email is not verified.')
  }

  return {
    uid: payload.sub,
    email: payload.email.toLowerCase().trim(),
    name: typeof payload.name === 'string' ? payload.name.trim() : '',
  }
}
