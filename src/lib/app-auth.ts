import 'server-only'

import config from '@payload-config'
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { type AuthenticatedUser, createAuthToken, createPayloadRequest, getPayload } from 'payload'
import type { User } from '@/payload-types'
import { buildPasswordResetOtpEmail, sendBrevoSingleEmail } from './brevo'
import { verifyFirebaseIdToken } from './firebase-auth-server'

const SESSION_COOKIE = 'app-session'
const USER_COLLECTION = 'users' as const

const OTP_TTL_MS = 10 * 60 * 1000
const OTP_COOLDOWN_MS = 30 * 1000
const OTP_MAX_ATTEMPTS = 5
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000

export type AppUser = User & { collection: 'users' }

export type AuthResult = { success: true } | { success: false; message: string }

function hashOtp(secret: string, userId: string, code: string): string {
  return createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex')
}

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

  const normalizedEmail = email.toLowerCase().trim()

  try {
    const payload = await getPayload({ config })
    const existing = await payload.find({
      collection: USER_COLLECTION,
      depth: 0,
      limit: 1,
      overrideAccess: true,
      showHiddenFields: true,
      where: { email: { equals: normalizedEmail } },
    })

    const user = existing.docs[0]
    if (!user) {
      return { success: true }
    }

    const requestedAt = user.resetPasswordRequestedAt
    if (requestedAt && Date.now() - new Date(requestedAt).getTime() < OTP_COOLDOWN_MS) {
      return {
        success: false,
        message: 'Please wait 30 seconds before requesting a new code.',
      }
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
    const digest = hashOtp(payload.secret, String(user.id), code)
    const nowIso = new Date().toISOString()

    await payload.update({
      collection: USER_COLLECTION,
      id: user.id,
      data: {
        resetPasswordToken: `otp:0:${digest}`,
        resetPasswordExpiration: new Date(Date.now() + OTP_TTL_MS).toISOString(),
        resetPasswordRequestedAt: nowIso,
      },
      overrideAccess: true,
    })

    const { html, text } = buildPasswordResetOtpEmail({
      name: user.name || 'friend',
      code,
    })

    try {
      await sendBrevoSingleEmail({
        to: user.email,
        subject: 'Your Hush Holly password reset code',
        html,
        text,
      })
    } catch (emailError) {
      await payload
        .update({
          collection: USER_COLLECTION,
          id: user.id,
          data: { resetPasswordRequestedAt: null },
          overrideAccess: true,
        })
        .catch(() => {})
      throw emailError
    }

    return { success: true }
  } catch (error) {
    console.error('[auth] Password reset request failed:', error)
    return {
      success: false,
      message: "We couldn't send the reset code right now. Try again in a moment.",
    }
  }
}

export async function verifyPasswordResetOtp(
  email: string,
  rawCode: string,
): Promise<{ success: true; resetToken: string } | { success: false; message: string }> {
  const normalizedEmail = email.toLowerCase().trim()
  const code = rawCode.replace(/[\s-]+/g, '')
  if (!/^\d{6}$/.test(code)) {
    return { success: false, message: 'Enter the 6-digit code from your email.' }
  }

  const invalidMessage =
    'That code is invalid or has expired. Double-check it or request a new code.'

  try {
    const payload = await getPayload({ config })
    const existing = await payload.find({
      collection: USER_COLLECTION,
      depth: 0,
      limit: 1,
      overrideAccess: true,
      showHiddenFields: true,
      where: { email: { equals: normalizedEmail } },
    })

    const user = existing.docs[0]
    if (
      !user ||
      typeof user.resetPasswordToken !== 'string' ||
      !user.resetPasswordToken.startsWith('otp:') ||
      !user.resetPasswordExpiration ||
      new Date(user.resetPasswordExpiration) <= new Date()
    ) {
      return { success: false, message: invalidMessage }
    }

    const parts = user.resetPasswordToken.split(':')
    if (parts.length !== 3) {
      return { success: false, message: invalidMessage }
    }

    const attempts = Number(parts[1])
    const storedHex = parts[2]
    if (
      !Number.isInteger(attempts) ||
      attempts < 0 ||
      attempts >= OTP_MAX_ATTEMPTS ||
      !/^[a-f0-9]{64}$/.test(storedHex)
    ) {
      return { success: false, message: invalidMessage }
    }

    const expectedHex = hashOtp(payload.secret, String(user.id), code)
    const matched = timingSafeEqual(Buffer.from(storedHex, 'hex'), Buffer.from(expectedHex, 'hex'))

    if (!matched) {
      const nextAttempts = attempts + 1
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        await payload.update({
          collection: USER_COLLECTION,
          id: user.id,
          data: {
            resetPasswordToken: null,
            resetPasswordExpiration: null,
          },
          overrideAccess: true,
        })
        return {
          success: false,
          message: 'Too many incorrect attempts. Please request a new code.',
        }
      }

      await payload.update({
        collection: USER_COLLECTION,
        id: user.id,
        data: {
          resetPasswordToken: `otp:${nextAttempts}:${storedHex}`,
        },
        overrideAccess: true,
      })
      return { success: false, message: invalidMessage }
    }

    const resetToken = randomBytes(24).toString('hex')
    await payload.update({
      collection: USER_COLLECTION,
      id: user.id,
      data: {
        resetPasswordToken: resetToken,
        resetPasswordExpiration: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString(),
      },
      overrideAccess: true,
    })

    return { success: true, resetToken }
  } catch (error) {
    console.error('[auth] OTP verification failed:', error)
    return { success: false, message: invalidMessage }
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
      message: 'That reset session is invalid or has expired. Request a new code.',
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
