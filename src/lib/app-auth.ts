import 'server-only'

import config from '@payload-config'
import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { type AuthenticatedUser, createAuthToken, createPayloadRequest, getPayload } from 'payload'
import type { User } from '@/payload-types'
import { verifyFirebaseIdToken } from './firebase-auth-server'

const SESSION_COOKIE = 'app-session'
const USER_COLLECTION = 'users' as const

export type AppUser = User & { collection: 'users' }

export type AuthResult = { success: true } | { success: false; message: string }

async function setSessionCookie(token: string) {
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 14,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null

  const payload = await getPayload({ config })
  const authHeaders = new Headers({ Authorization: `JWT ${token}` })
  const { user } = await payload.auth({ headers: authHeaders })

  if (!user || user.collection !== USER_COLLECTION) return null
  return user as AppUser
}

export async function loginWithEmail(email: string, password: string): Promise<AuthResult> {
  try {
    const payload = await getPayload({ config })
    const result = await payload.login({
      collection: USER_COLLECTION,
      data: { email, password },
    })

    if (!result.token) {
      return { success: false, message: "We couldn't start your session." }
    }

    await setSessionCookie(result.token)
    return { success: true }
  } catch {
    return { success: false, message: 'Incorrect email or password.' }
  }
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  if (!process.env.BREVO_API_KEY) {
    return { success: false, message: 'Password reset emails are not configured yet.' }
  }

  try {
    const payload = await getPayload({ config })
    await payload.forgotPassword({
      collection: USER_COLLECTION,
      data: { email },
      overrideAccess: true,
    })
    return { success: true }
  } catch (error) {
    console.error('[auth] Password reset request failed:', error)
    return {
      success: false,
      message: "We couldn't send the reset email right now. Try again in a moment.",
    }
  }
}

export async function resetPasswordWithToken(token: string, password: string): Promise<AuthResult> {
  try {
    const payload = await getPayload({ config })
    const result = await payload.resetPassword({
      collection: USER_COLLECTION,
      data: { token, password },
      overrideAccess: true,
    })

    if (result.token) {
      await setSessionCookie(result.token)
    }

    return { success: true }
  } catch {
    return {
      success: false,
      message: 'That reset link is invalid or has expired. Request a new one.',
    }
  }
}

export async function loginWithGoogle(idToken: string): Promise<AuthResult> {
  try {
    const verified = await verifyFirebaseIdToken(idToken)
    const payload = await getPayload({ config })

    const existing = await payload.find({
      collection: USER_COLLECTION,
      depth: 0,
      limit: 1,
      overrideAccess: true,
      showHiddenFields: true,
      where: { email: { equals: verified.email } },
    })

    let user = existing.docs[0]
    if (!user) {
      const fallbackName = verified.email.split('@')[0] || 'Friend'
      const candidate = verified.name.length >= 2 ? verified.name : fallbackName
      const name = (candidate.length >= 2 ? candidate : 'Friend').slice(0, 80)

      user = await payload.create({
        collection: USER_COLLECTION,
        data: {
          email: verified.email,
          name,
          password: randomBytes(32).toString('hex'),
        },
        overrideAccess: true,
      })
    }

    if (user.lockUntil && new Date(user.lockUntil) > new Date()) {
      return {
        success: false,
        message: 'This account is temporarily locked. Try again in a few minutes.',
      }
    }

    const {
      hash: _hash,
      salt: _salt,
      ...sessionUser
    } = user as User & {
      hash?: string | null
      salt?: string | null
    }

    const req = await createPayloadRequest({ payload })
    const collectionConfig = payload.collections[USER_COLLECTION].config
    const { token } = await createAuthToken({
      type: 'login',
      collectionConfig,
      email: user.email,
      label: 'Google Sign-In',
      req,
      user: {
        ...sessionUser,
        collection: USER_COLLECTION,
        _strategy: 'local-jwt',
      } as AuthenticatedUser,
    })

    await setSessionCookie(token)
    return { success: true }
  } catch (error) {
    console.error('[auth] Google login failed:', error)
    return {
      success: false,
      message: "We couldn't sign you in with Google. Please try again.",
    }
  }
}

export async function logoutAppUser() {
  ;(await cookies()).delete(SESSION_COOKIE)
}
