'use server'

import config from '@payload-config'
import { getPayload } from 'payload'
import { getCurrentUser, loginWithEmail, logoutAppUser } from '@/lib/app-auth'
import { relationID } from '@/lib/ids'

export type ActionState = {
  success: boolean
  message: string
  roomID?: string
}

const initialError = (message: string): ActionState => ({
  success: false,
  message,
})

const text = (formData: FormData, key: string, maxLength: number): string => {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export async function loginAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const email = text(formData, 'email', 200).toLowerCase()
  const password = text(formData, 'password', 200)
  if (!email || !password) return initialError('Enter your email and password.')

  const result = await loginWithEmail(email, password)
  return result.success ? { success: true, message: 'Welcome back.' } : initialError(result.message)
}

export async function signupAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const name = text(formData, 'name', 80)
  const email = text(formData, 'email', 200).toLowerCase()
  const password = text(formData, 'password', 200)

  if (name.length < 2) return initialError('Enter your name.')
  if (!email.includes('@')) return initialError('Enter a valid email.')
  if (password.length < 8) {
    return initialError('Use at least 8 characters for your password.')
  }

  try {
    const payload = await getPayload({ config })
    await payload.create({
      collection: 'users',
      data: { email, name, password },
      overrideAccess: false,
    })

    const result = await loginWithEmail(email, password)
    return result.success
      ? { success: true, message: 'Your account is ready.' }
      : initialError('Account created. Please sign in.')
  } catch {
    return initialError('That email may already have an account.')
  }
}

export async function logoutAction(): Promise<void> {
  await logoutAppUser()
}

export async function createRoomAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return initialError('Please sign in again.')

  const name = text(formData, 'name', 100)
  const message = text(formData, 'message', 600)
  const dateValue = text(formData, 'exchangeDate', 40)
  const budgetValue = text(formData, 'budget', 20)
  const budget = budgetValue ? Number(budgetValue) : undefined

  if (name.length < 3) return initialError('Give your room a name.')
  if (budget !== undefined && (!Number.isFinite(budget) || budget < 0)) {
    return initialError('Enter a valid budget.')
  }

  try {
    const payload = await getPayload({ config })
    const room = await payload.create({
      collection: 'rooms',
      data: {
        budget,
        code: '',
        exchangeDate: dateValue ? new Date(`${dateValue}T12:00:00`).toISOString() : undefined,
        members: [user.id],
        message,
        name,
        owner: user.id,
        status: 'open',
      },
      overrideAccess: false,
      user,
    })

    return {
      success: true,
      message: 'Room created.',
      roomID: String(room.id),
    }
  } catch {
    return initialError("We couldn't create the room. Try again.")
  }
}

export async function joinRoomAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return initialError('Please sign in again.')

  const code = text(formData, 'code', 10).replace(/\s/g, '').toUpperCase()
  const displayName = text(formData, 'displayName', 80)
  if (!/^[A-F0-9]{10}$/.test(code)) {
    return initialError('Enter the 10-character invite code.')
  }
  if (displayName.length < 2) return initialError('Enter your name for the room.')

  try {
    const payload = await getPayload({ config })
    const found = await payload.find({
      collection: 'rooms',
      context: { joinRoomCode: code },
      depth: 0,
      limit: 1,
      overrideAccess: false,
      user,
      where: { code: { equals: code } },
    })
    const room = found.docs[0]
    if (!room) return initialError('No room matches that invite code.')
    if (room.status === 'drawn') {
      return initialError('This room has already drawn names.')
    }

    await payload.update({
      collection: 'rooms',
      id: room.id,
      context: { joinRoomCode: code },
      data: { members: room.members },
      overrideAccess: false,
      user,
    })

    const existing = await payload.find({
      collection: 'participants',
      depth: 0,
      limit: 1,
      overrideAccess: false,
      user,
      where: {
        and: [{ room: { equals: room.id } }, { user: { equals: user.id } }],
      },
    })

    if (existing.totalDocs === 0) {
      await payload.create({
        collection: 'participants',
        data: { displayName, room: room.id, user: user.id },
        overrideAccess: false,
        user,
      })
    }

    return {
      success: true,
      message: "You're in.",
      roomID: String(room.id),
    }
  } catch {
    return initialError("We couldn't join that room. Check the code and try again.")
  }
}

export async function updatePreferencesAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return initialError('Please sign in again.')

  const participantID = text(formData, 'participantID', 100)
  if (!participantID) return initialError('Your participant profile is missing.')

  try {
    const payload = await getPayload({ config })
    await payload.update({
      collection: 'participants',
      id: participantID,
      data: {
        avoid: text(formData, 'avoid', 800),
        deliveryNotes: text(formData, 'deliveryNotes', 500),
        displayName: text(formData, 'displayName', 80),
        favorites: text(formData, 'favorites', 800),
        wishes: text(formData, 'wishes', 1200),
      },
      overrideAccess: false,
      user,
    })
    return { success: true, message: 'Your wishlist is saved.' }
  } catch {
    return initialError("We couldn't save your wishlist.")
  }
}

export async function drawNamesAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return initialError('Please sign in again.')

  const roomID = text(formData, 'roomID', 100)
  if (!roomID) return initialError('Room not found.')

  try {
    const payload = await getPayload({ config })
    const room = await payload.findByID({
      collection: 'rooms',
      id: roomID,
      depth: 0,
      overrideAccess: false,
      user,
    })

    if (relationID(room.owner) !== String(user.id)) {
      return initialError('Only the organizer can draw names.')
    }
    if (room.status === 'drawn') {
      return initialError('Names have already been drawn.')
    }

    const result = await payload.find({
      collection: 'participants',
      depth: 0,
      limit: 1000,
      overrideAccess: false,
      sort: 'createdAt',
      user,
      where: { room: { equals: room.id } },
    })
    if (result.totalDocs < 2) {
      return initialError('At least two people are needed to draw names.')
    }

    const shuffled = [...result.docs]
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
    }

    for (let index = 0; index < shuffled.length; index += 1) {
      const giver = shuffled[index]
      const recipient = shuffled[(index + 1) % shuffled.length]
      await payload.update({
        collection: 'participants',
        id: giver.id,
        context: { drawRoomID: String(room.id) },
        data: { assignedTo: recipient.id },
        overrideAccess: false,
        user,
      })
    }

    await payload.update({
      collection: 'rooms',
      id: room.id,
      context: { drawRoomID: String(room.id) },
      data: { drawnAt: new Date().toISOString(), status: 'drawn' },
      overrideAccess: false,
      user,
    })

    return { success: true, message: 'Names are drawn. Your match is ready.' }
  } catch {
    return initialError("We couldn't draw names. Nothing was revealed.")
  }
}
