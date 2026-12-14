import 'server-only'

import config from '@payload-config'
import { cookies } from 'next/headers'
import { getPayload } from 'payload'
import type { User } from '@/payload-types'

const SESSION_COOKIE = 'app-session'
const USER_COLLECTION = 'users'

export type AppUser = User & { collection: 'users' }

export type AuthResult = { success: true } | { success: false; message: string }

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

    ;(await cookies()).set(SESSION_COOKIE, result.token, {
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 14,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })

    return { success: true }
  } catch {
    return { success: false, message: 'Incorrect email or password.' }
  }
}

export async function logoutAppUser() {
  ;(await cookies()).delete(SESSION_COOKIE)
}
