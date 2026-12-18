'use server'

import config from '@payload-config'
import { APIError, getPayload } from 'payload'
import { randomUUID } from 'node:crypto'
import { reactions, readRoom, webLink, type Wish } from '@/lib/exchange'
import {
  getCurrentUser,
  loginWithEmail,
  loginWithGoogle,
  logoutAppUser,
  requestPasswordReset,
  resetPasswordWithToken,
  verifyPasswordResetOtp,
} from '@/lib/app-auth'
import { sendDrawEmails } from '@/lib/email'
import { relationID, relationIDs } from '@/lib/ids'
import { fetchLinkPreview, type LinkPreviewResult } from '@/lib/link-preview'

export type ActionState = {
  success: boolean
  message: string
  roomID?: string
  resetToken?: string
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

export async function googleLoginAction(idToken: string): Promise<ActionState> {
  if (typeof idToken !== 'string' || idToken.length < 20 || idToken.length > 10000) {
    return initialError("We couldn't verify your Google sign-in. Try again.")
  }

  const result = await loginWithGoogle(idToken)
  return result.success
    ? { success: true, message: 'Signed in with Google.' }
    : initialError(result.message)
}

export async function forgotPasswordAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = text(formData, 'email', 200).toLowerCase()
  if (!email.includes('@')) return initialError('Enter a valid email address.')

  const result = await requestPasswordReset(email)
  return result.success
    ? {
        success: true,
        message:
          'If an account exists for that email, we sent a 6-digit reset code. Check your inbox (and spam folder).',
      }
    : initialError(result.message)
}

export async function verifyResetOtpAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = text(formData, 'email', 200).toLowerCase()
  const code = text(formData, 'code', 20)
  if (!email.includes('@')) return initialError('Enter a valid email address.')

  const result = await verifyPasswordResetOtp(email, code)
  return result.success
    ? {
        success: true,
        message: 'Code verified.',
        resetToken: result.resetToken,
      }
    : initialError(result.message)
}

export async function resetPasswordAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = text(formData, 'token', 200)
  const password = text(formData, 'password', 200)
  const confirmPassword = text(formData, 'confirmPassword', 200)

  if (token.length < 10) return initialError('This password reset session is missing or invalid.')
  if (password.length < 8) {
    return initialError('Use at least 8 characters for your new password.')
  }
  if (password !== confirmPassword) return initialError('Those passwords do not match.')

  const result = await resetPasswordWithToken(token, password)
  return result.success
    ? { success: true, message: 'Your password has been updated. Taking you to your rooms…' }
    : initialError(result.message)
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

  let details
  try {
    details = readRoom(formData)
  } catch (error) {
    return initialError(error instanceof Error ? error.message : 'Check the room details.')
  }
  try {
    const payload = await getPayload({ config })
    const room = await payload.create({
      collection: 'rooms',
      data: {
        ...details,
        code: '',
        members: [user.id],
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
    if (relationIDs(room.members).includes(user.id)) {
      const joined = await payload.find({
        collection: 'participants',
        where: { room: { equals: room.id }, user: { equals: user.id } },
        limit: 1,
        depth: 0,
        overrideAccess: false,
        user,
      })
      if (joined.docs.length) return { success: true, message: 'Welcome back.', roomID: room.id }
    }
    if (room.invitesClosed) return initialError('Your host has paused invitations.')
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
  const displayName = text(formData, 'displayName', 80)
  if (!displayName) return initialError('Please enter your name.')
  if (!participantID) return initialError('Your participant profile is missing.')

  try {
    const payload = await getPayload({ config })
    const profile = await payload.findByID({
      collection: 'participants',
      id: participantID,
      depth: 0,
      overrideAccess: false,
      user,
    })
    if (relationID(profile.user) !== user.id) return initialError('Only edit your own wishlist.')
    const keys = formData.getAll('giftKey')
    if (keys.length > 12) return initialError('Use up to 12 gift links.')
    const giftLinks: Wish[] = []
    for (const [i, key] of keys.entries()) {
      const value = (field: string) => String(formData.getAll(field)[i] ?? '').trim()
      const title = value('giftTitle'),
        link = webLink(value('giftLink')),
        image = webLink(value('giftImage')),
        cost = value('giftPrice')
      if (!link || !title || title.length > 100 || (value('giftImage') && !image))
        return initialError('Give each item a name and use HTTPS links for products and images.')
      if (cost && (!/^\d+(\.\d{1,2})?$/.test(cost) || Number(cost) > 100000))
        return initialError('Check your gift prices.')
      const previous = profile.giftLinks?.find((item) => item.key === key && item.link === link)
      if (previous && giftLinks.some((item) => item.key === key))
        return initialError('Duplicate item.')
      giftLinks.push({
        key: previous?.key ?? randomUUID(),
        title,
        link,
        image,
        price: cost ? Number(cost) : null,
      })
    }
    await payload.update({
      collection: 'participants',
      context: { editWishlist: true },
      id: participantID,
      data: {
        avoid: text(formData, 'avoid', 800),
        deliveryNotes: text(formData, 'deliveryNotes', 500),
        displayName,
        giftLinks,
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

async function dispatchRoomDrawEmails(
  payload: Awaited<ReturnType<typeof getPayload>>,
  room: {
    id: string | number
    name: string
    theme?: 'sleigh' | 'cabin' | 'snow' | null
    exchangeDate?: string | null
    budget?: number | null
    members?: unknown
  },
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
) {
  const participantsResult = await payload.find({
    collection: 'participants',
    where: { room: { equals: room.id } },
    depth: 0,
    pagination: false,
    overrideAccess: false,
    user,
  })
  const memberIDs = new Set(relationIDs(room.members))
  const active = participantsResult.docs.filter((p) => memberIDs.has(relationID(p.user)))
  const userIDs = [...new Set(active.map((p) => relationID(p.user)).filter(Boolean))]
  if (!userIDs.length) {
    return { sent: 0, skipped: true, error: 'No active participants found.' }
  }
  const usersResult = await payload.find({
    collection: 'users',
    where: { id: { in: userIDs } },
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const emailByUserId = new Map(usersResult.docs.map((u) => [String(u.id), u.email]))
  const recipients = active.flatMap((p) => {
    const email = emailByUserId.get(relationID(p.user))
    return email ? [{ email, displayName: p.displayName }] : []
  })
  return sendDrawEmails({
    roomId: String(room.id),
    roomName: room.name,
    theme: room.theme ?? 'sleigh',
    exchangeDate: room.exchangeDate ?? null,
    budget: room.budget ?? null,
    recipients,
  })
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

    const count = Number(formData.get('count'))
    if (!Number.isInteger(count) || count < 2)
      return initialError('At least two people are needed.')
    await payload.update({
      collection: 'rooms',
      id: room.id,
      context: { drawRoomID: room.id, drawCount: count },
      data: { status: 'drawn' },
      overrideAccess: false,
      user,
      depth: 0,
    })

    let sentCount = 0
    try {
      const emailResult = await dispatchRoomDrawEmails(payload, room, user)
      sentCount = emailResult.sent
    } catch (emailError) {
      console.error('[drawNamesAction] Draw succeeded, email dispatch failed:', emailError)
    }

    return {
      success: true,
      message:
        sentCount > 0
          ? 'Names are drawn and emails are on their way.'
          : 'Names are drawn. Your match is ready.',
    }
  } catch (error) {
    if (error instanceof APIError && error.status === 409) return initialError(error.message)
    return initialError("We couldn't draw names. Check the group and restrictions.")
  }
}

export async function sendDrawEmailsAction(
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
      return initialError('Only the host can send match emails.')
    }
    if (room.status !== 'drawn') {
      return initialError('Draw names before sending match emails.')
    }

    const emailResult = await dispatchRoomDrawEmails(payload, room, user)
    if (emailResult.skipped || emailResult.sent === 0) {
      return initialError(emailResult.error || "We couldn't send match emails right now.")
    }

    return {
      success: true,
      message: `Match emails sent to ${emailResult.sent} ${emailResult.sent === 1 ? 'person' : 'people'}.`,
    }
  } catch {
    return initialError("We couldn't send match emails. Try again.")
  }
}

export async function editRoomAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return initialError('Please sign in again.')
  const roomID = text(form, 'roomID', 100)
  if (!roomID) return initialError('Missing room.')
  try {
    const payload = await getPayload({ config })
    const room = await payload.findByID({
      collection: 'rooms',
      id: roomID,
      depth: 0,
      user,
      overrideAccess: false,
    })
    if (relationID(room.owner) !== user.id) return initialError('Only the host can make changes.')
    if (room.updatedAt !== form.get('version'))
      return initialError('The room changed. Close this window and refresh before editing.')
    const removeID = text(form, 'removeID', 100)
    const context = { manageRoomID: roomID, removeID, editInvites: room.status === 'open' }
    if (removeID) {
      if (room.status !== 'open') return initialError('Names have already been drawn.')
      await payload.update({
        collection: 'rooms',
        id: roomID,
        data: { members: room.members },
        user,
        overrideAccess: false,
        context,
        depth: 0,
      })
      return { success: true, message: 'Participant removed.' }
    }
    let details
    try {
      details = readRoom(form)
    } catch (error) {
      return initialError(error instanceof Error ? error.message : 'Check the room details.')
    }
    const reminder = String(form.get('reminder') ?? '').trim()
    if (reminder.length > 180) return initialError('Keep your reminder under 181 characters.')
    const first = form.getAll('first'),
      second = form.getAll('second')
    if (first.length !== second.length || first.length > 200)
      return initialError('Check the draw restrictions.')
    const exclusions = first.map((a, i) => ({ first: String(a), second: String(second[i]) }))
    if (exclusions.some(({ first, second }) => !first || !second || first === second))
      return initialError('Choose two different people per restriction.')
    await payload.update({
      collection: 'rooms',
      id: roomID,
      context,
      user,
      overrideAccess: false,
      depth: 0,
      data: {
        ...details,
        reminder,
        ...(room.status === 'open'
          ? { invitesClosed: form.get('paused') === 'on', exclusions }
          : {}),
      },
    })
    return { success: true, message: 'Room updated.' }
  } catch {
    return initialError('Could not update this room. Refresh and check your settings.')
  }
}

export async function deleteRoomAction(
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

    if (relationID(room.owner) !== user.id) {
      return initialError('Only the host can delete this room.')
    }

    await payload.delete({
      collection: 'rooms',
      id: room.id,
      depth: 0,
      overrideAccess: false,
      user,
    })

    return { success: true, message: 'Room deleted.' }
  } catch {
    return initialError("We couldn't delete this room. Try again.")
  }
}

export async function mailAction(form: FormData): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return initialError('Please sign in again.')
  const roomID = text(form, 'roomID', 100),
    kind = form.get('kind')
  const body = String(form.get('body') ?? '').trim()
  if (!roomID || (kind !== 'reaction' && (!body || body.length > 400)))
    return initialError('Enter a message of up to 400 characters.')
  const options = {
    collection: 'santa-notes' as const,
    context: { mailRoomID: roomID },
    depth: 0,
    user,
    overrideAccess: false,
  }
  try {
    const payload = await getPayload({ config })
    if (kind === 'answer') {
      const id = text(form, 'id', 100)
      if (!id) return initialError('Missing question.')
      await payload.update({ ...options, id, data: { answer: body } })
    } else {
      const {
        docs: [me],
      } = await payload.find({
        collection: 'participants',
        where: { room: { equals: roomID }, user: { equals: user.id } },
        depth: 0,
        limit: 1,
        user,
        overrideAccess: false,
      })
      if (!me?.assignedTo) return initialError('Your match is not ready.')
      const recipient = relationID(me.assignedTo)
      if (kind === 'question')
        await payload.create({ ...options, data: { kind, recipient, question: body } })
      else if (kind === 'reaction') {
        const item = text(form, 'item', 50)
        const reaction = [...reactions, 'clear' as const].find(
          (value) => value === form.get('reaction'),
        )
        if (!item || !reaction) return initialError('Choose a reaction.')
        await payload.create({ ...options, data: { kind, item, recipient, reaction } })
      } else return initialError('Invalid message.')
    }
    return { success: true, message: 'Sent.' }
  } catch (error) {
    console.error('[mailAction] Failed to send note:', error)
    if (error instanceof APIError && error.status === 409) return initialError(error.message)
    return initialError('Could not send. Refresh the room and try again.')
  }
}

export async function fetchLinkPreviewAction(url: string): Promise<LinkPreviewResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, note: 'Please sign in again.' }
  return fetchLinkPreview(url)
}
