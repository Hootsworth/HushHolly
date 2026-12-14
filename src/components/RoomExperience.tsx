'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  drawNamesAction,
  updatePreferencesAction,
  type ActionState,
} from '@/app/(frontend)/actions'
import { CalendarIcon, GiftIcon, LockIcon, UsersIcon } from '@/components/Icons'

import Image from 'next/image'
import Panel from './Panel'

type Participant = {
  assignedTo: {
    avoid: string
    displayName: string
    favorites: string
    id: string
    wishes: string
  } | null
  displayName: string
  hasWishes: boolean
  id: string
  isCurrent: boolean
  preferences: null | {
    avoid: string
    deliveryNotes: string
    favorites: string
    wishes: string
  }
}

type Room = {
  budget: number | null
  code: string
  date: string | null
  id: string
  isOwner: boolean
  message: string
  name: string
  status: 'open' | 'drawn'
}

const initialState: ActionState = { success: false, message: '' }

function formatDate(value: string | null) {
  if (!value) return 'Date to be decided'
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(new Date(value))
}

export default function RoomExperience({
  room,
  participants,
}: {
  room: Room
  participants: Participant[]
}) {
  const router = useRouter()
  const [preferenceState, updatePreferences, saving] = useActionState(
    updatePreferencesAction,
    initialState,
  )
  const [drawState, drawNames, drawing] = useActionState(drawNamesAction, initialState)
  const current = participants.find((participant) => participant.isCurrent)

  const [revealed, setRevealed] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [copy, setCopy] = useState('Copy code')
  const drawn = room.status === 'drawn'
  const match = current?.assignedTo
  const ready = participants.filter((p) => p.hasWishes).length

  useEffect(() => {
    if (preferenceState.success || drawState.success) router.refresh()
  }, [preferenceState, drawState, router])

  useEffect(() => {
    if (copy === 'Copy code') return
    const timer = setTimeout(() => setCopy('Copy code'), 3000)
    return () => clearTimeout(timer)
  }, [copy])

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(room.code)
      setCopy('Copied!')
    } catch {
      setCopy('Select the code to copy')
    }
  }

  return (
    <div className="page-width py-10 wrap-anywhere sm:py-14">
      <section className="arrive flex flex-col justify-between gap-7 border-b border-rule pb-10 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <p className="caption">
            {drawn ? 'Names drawn' : 'Collecting wishes'}
            {room.isOwner ? ' · You’re hosting' : ''}
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] font-medium tracking-[-.05em] sm:text-6xl">
            {room.name}
          </h1>
          {room.message && (
            <p className="mt-4 whitespace-pre-wrap text-lg text-muted">{room.message}</p>
          )}
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
            <span className="flex items-center gap-2">
              <CalendarIcon className="size-4 text-cherry" />
              {formatDate(room.date)}
            </span>
            <span className="flex items-center gap-2">
              <GiftIcon className="size-4 text-cherry" />
              {room.budget !== null ? `$${room.budget} budget` : 'No budget set'}
            </span>
            <span className="flex items-center gap-2">
              <UsersIcon className="size-4 text-cherry" />
              {participants.length} {participants.length === 1 ? 'person' : 'people'}
            </span>
          </div>
        </div>
        {!drawn && (
          <div className="flex shrink-0 items-center gap-5 border border-dashed border-cherry/60 p-5 sm:gap-7">
            <Image src="/invite.webp" width={96} height={96} alt="" className="w-18 sm:w-24" />
            <div>
              <h2 className="caption">Invite code</h2>
              <code className="mt-1 block text-xl font-semibold tracking-wider select-all sm:text-2xl">
                {room.code}
              </code>
              <button
                className="ink-link mt-1 text-sm font-semibold text-cherry"
                onClick={copyInvite}
                aria-live="polite"
              >
                <span className="arrive block" key={copy}>
                  {copy}
                </span>
              </button>
            </div>
          </div>
        )}
      </section>
      {drawn && (
        <section className="arrive mt-9 border border-cherry/40 bg-cherry/[.035] p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-5">
            <Image src="/present.webp" alt="" width={94} height={94} className="w-18 sm:w-24" />
            <div className="flex-1">
              <p className="caption mb-2 flex items-center gap-2">
                <LockIcon className="size-4" /> For your eyes only
              </p>
              <h2 className="panel-title">
                {match ? 'Your secret match' : 'Your match is sealed'}
              </h2>
            </div>
            {match ? (
              <button
                className="primary-button w-full sm:w-auto"
                aria-expanded={revealed}
                onClick={() => setRevealed(!revealed)}
              >
                {revealed ? 'Hide match' : 'Reveal my match'}
              </button>
            ) : (
              <button onClick={() => router.refresh()} className="secondary-button">
                Refresh match
              </button>
            )}
          </div>
          {revealed && match && (
            <div className="arrive mt-6 border-t border-rule pt-6">
              <p className="font-display text-3xl">
                You’re giving to <em className="text-cherry">{match.displayName}</em>
              </p>
              <dl className="mt-6 grid gap-6 sm:grid-cols-3">
                {[
                  ['Their wishlist', match.wishes],
                  ['Favorites', match.favorites],
                  ['Best to avoid', match.avoid],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="caption">{label}</dt>
                    <dd className="mt-2 whitespace-pre-wrap text-muted">
                      {value || 'No notes yet'}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      )}
      <div className="arrive mt-10 grid gap-12 [animation-delay:100ms] lg:grid-cols-[1.65fr_1fr]">
        <section>
          <div className="mb-6 flex items-center gap-4">
            <Image src="/wishlist.webp" alt="" width={66} height={66} />
            <h2 className="panel-title">Your wishlist</h2>
          </div>
          {current?.preferences ? (
            <form action={updatePreferences} className="grid gap-5 sm:grid-cols-2">
              <input name="participantID" type="hidden" value={current.id} />
              <label className="sm:col-span-2">
                <span className="form-label">Your name in this room</span>
                <input
                  className="field"
                  defaultValue={current.displayName}
                  maxLength={80}
                  name="displayName"
                  required
                />
              </label>
              {(
                [
                  ['wishes', 'Gift ideas', 'Books, cozy socks, pottery…', 1200],
                  ['favorites', 'Favorites', 'Colors, snacks, hobbies, shops…', 800],
                  ['avoid', 'Best to avoid', 'Allergies or things you already have…', 800],
                  [
                    'deliveryNotes',
                    'Private notes (only you)',
                    'Delivery reminders for yourself…',
                    500,
                  ],
                ] as const
              ).map(([key, label, example, max]) => (
                <label key={key}>
                  <span className="form-label">{label}</span>
                  <textarea
                    className="field min-h-28"
                    name={key}
                    defaultValue={current.preferences?.[key]}
                    maxLength={max}
                    placeholder={example}
                  />
                </label>
              ))}
              <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
                <button className="primary-button" disabled={saving}>
                  {saving ? 'Saving…' : 'Save my wishlist'}
                </button>
                {!saving && (
                  <p role="status" className="arrive text-sm font-semibold text-cherry">
                    {preferenceState.message}
                  </p>
                )}
              </div>
            </form>
          ) : (
            <p>Your participant profile could not be loaded.</p>
          )}
        </section>
        <aside className="lg:border-l lg:border-rule lg:pl-10">
          <div className="flex items-center justify-between gap-4">
            <h2 className="panel-title">The group</h2>
            <button
              className="ink-link text-sm font-semibold text-cherry"
              onClick={() => router.refresh()}
            >
              Refresh
            </button>
          </div>
          <p className="mt-2 text-sm text-muted">
            {ready} of {participants.length} wishlists started
          </p>
          <ul className="mt-5 divide-y divide-rule border-y border-rule">
            {participants.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-4">
                <span className="font-medium">
                  {p.displayName}
                  {p.isCurrent && <em className="ml-2 text-sm text-muted">You</em>}
                </span>
                <span className={`shrink-0 text-sm ${p.hasWishes ? 'text-cherry' : 'text-muted'}`}>
                  {p.hasWishes ? 'List started' : 'No wishes yet'}
                </span>
              </li>
            ))}
          </ul>
          {!drawn && (
            <div className="mt-8">
              {room.isOwner ? (
                <>
                  <h3 className="font-display text-2xl tracking-tight">Ready for the draw?</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {participants.length < 2
                      ? 'Invite at least one more person, then refresh the group.'
                      : 'Check that everyone has joined before drawing names.'}
                  </p>
                  <button
                    className="secondary-button mt-5 w-full"
                    disabled={participants.length < 2 || drawing}
                    onClick={() => setConfirm(true)}
                  >
                    Draw names
                  </button>
                  {confirm && !drawState.success && (
                    <Panel onClose={() => setConfirm(false)}>
                      <h2 className="panel-title" id="panel-title">
                        Draw names?
                      </h2>
                      <p className="mt-3 leading-relaxed text-muted">
                        All {participants.length} people will get a private match. Nobody else can
                        join after this, and the draw can’t be undone.
                      </p>
                      <form action={drawNames} className="mt-6">
                        <input name="roomID" type="hidden" value={room.id} />
                        <button className="primary-button w-full" disabled={drawing}>
                          {drawing ? 'Drawing names…' : 'Confirm draw'}
                        </button>
                        {drawState.message && (
                          <p role="status" className="mt-3 text-cherry">
                            {drawState.message}
                          </p>
                        )}
                      </form>
                    </Panel>
                  )}
                </>
              ) : (
                <p className="text-muted">
                  Once your host draws names, refresh this room to open your secret match.
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
