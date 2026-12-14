'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  drawNamesAction,
  updatePreferencesAction,
  type ActionState,
} from '@/app/(frontend)/actions'
import { CalendarIcon, GiftIcon, LockIcon, SparkleIcon, UsersIcon } from '@/components/Icons'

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
  preferences: {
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
  const [copied, setCopied] = useState(false)
  const [preferenceState, updatePreferences, saving] = useActionState(
    updatePreferencesAction,
    initialState,
  )
  const [drawState, drawNames, drawing] = useActionState(drawNamesAction, initialState)
  const current = participants.find((participant) => participant.isCurrent)

  useEffect(() => {
    if (preferenceState.success || drawState.success) router.refresh()
  }, [drawState.success, preferenceState.success, router])

  const copyCode = async () => {
    await navigator.clipboard.writeText(room.code)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-10 lg:py-12">
      <section className="relative overflow-hidden rounded-[2rem] bg-[#18392f] px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="absolute -right-20 -top-24 size-64 rounded-full border-[42px] border-[#c74332]/30" />
        <div className="absolute bottom-0 right-1/3 size-28 translate-y-1/2 rounded-full bg-[#d9a84e]/20 blur-xl" />
        <div className="relative z-10 max-w-3xl">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] ${
                room.status === 'drawn'
                  ? 'bg-[#d7ebdf] text-[#1f5b40]'
                  : 'bg-[#f2d9cf] text-[#8f392d]'
              }`}
            >
              {room.status === 'drawn' ? 'Names drawn' : 'Collecting wishes'}
            </span>
            {room.isOwner && (
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#c7d6d0]">
                You’re organizing
              </span>
            )}
          </div>
          <h1 className="font-display text-4xl leading-tight font-semibold tracking-tight sm:text-6xl">
            {room.name}
          </h1>
          {room.message && (
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#c8d6d0]">{room.message}</p>
          )}
          <div className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-sm font-semibold text-[#d8e1dd]">
            <span className="flex items-center gap-2">
              <CalendarIcon className="size-4 text-[#efaa98]" />
              {formatDate(room.date)}
            </span>
            <span className="flex items-center gap-2">
              <GiftIcon className="size-4 text-[#efaa98]" />
              {room.budget ? `$${room.budget} budget` : 'No budget set'}
            </span>
            <span className="flex items-center gap-2">
              <UsersIcon className="size-4 text-[#efaa98]" />
              {participants.length} participants
            </span>
          </div>
        </div>
      </section>

      <div className="mt-7 grid gap-7 lg:grid-cols-[1.15fr_.85fr]">
        <div className="space-y-7">
          {room.status === 'drawn' && current?.assignedTo && (
            <section className="overflow-hidden rounded-[1.75rem] border border-[#e7c9bd] bg-[#fff9f5] shadow-lg shadow-[#8c5f4b]/8">
              <div className="border-b border-[#eedbd3] bg-[#f6e2da] px-6 py-4">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.17em] text-[#a44234]">
                  <LockIcon className="size-4" /> Only you can see this
                </p>
              </div>
              <div className="p-6 sm:p-8">
                <p className="text-sm font-semibold text-[#7b756f]">You’re giving to</p>
                <h2 className="font-display mt-1 text-4xl font-semibold text-[#c74332]">
                  {current.assignedTo.displayName}
                </h2>
                <div className="mt-7 grid gap-4 sm:grid-cols-3">
                  {[
                    ['Their wishlist', current.assignedTo.wishes],
                    ['Favorites', current.assignedTo.favorites],
                    ['Best to avoid', current.assignedTo.avoid],
                  ].map(([label, value]) => (
                    <div className="rounded-2xl border border-[#ead8ce] bg-white p-4" key={label}>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#9c4a3c]">
                        {label}
                      </h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#52665d]">
                        {value || 'No notes yet'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section className="rounded-[1.75rem] border border-[#ded1be] bg-white/75 p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[0.17em] text-[#c74332]">
                Your profile
              </p>
              <h2 className="font-display mt-2 text-3xl font-semibold">
                Help your Santa choose well
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#718077]">
                Add as much or as little as you like. You can update this from any device.
              </p>
            </div>
            {current ? (
              <form action={updatePreferences} className="grid gap-4 sm:grid-cols-2">
                <input name="participantID" type="hidden" value={current.id} />
                <label className="sm:col-span-2">
                  <span className="form-label">Name shown in this room</span>
                  <input
                    className="field"
                    defaultValue={current.displayName}
                    maxLength={80}
                    name="displayName"
                    required
                  />
                </label>
                <label>
                  <span className="form-label">Gift ideas or wishlist</span>
                  <textarea
                    className="field min-h-32 resize-none"
                    defaultValue={current.preferences.wishes}
                    maxLength={1200}
                    name="wishes"
                    placeholder="Books, cozy socks, pottery..."
                  />
                </label>
                <label>
                  <span className="form-label">Favorites</span>
                  <textarea
                    className="field min-h-32 resize-none"
                    defaultValue={current.preferences.favorites}
                    maxLength={800}
                    name="favorites"
                    placeholder="Colors, snacks, hobbies, shops..."
                  />
                </label>
                <label>
                  <span className="form-label">Best to avoid</span>
                  <textarea
                    className="field min-h-24 resize-none"
                    defaultValue={current.preferences.avoid}
                    maxLength={800}
                    name="avoid"
                    placeholder="Allergies, dislikes, no-clutter wishes..."
                  />
                </label>
                <label>
                  <span className="form-label">Private delivery notes</span>
                  <textarea
                    className="field min-h-24 resize-none"
                    defaultValue={current.preferences.deliveryNotes}
                    maxLength={500}
                    name="deliveryNotes"
                    placeholder="Address or delivery timing"
                  />
                </label>
                <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                  <p
                    className={`text-sm ${
                      preferenceState.success ? 'text-[#2c684c]' : 'text-[#a14335]'
                    }`}
                    role="status"
                  >
                    {preferenceState.message}
                  </p>
                  <button className="primary-button sm:w-auto" disabled={saving} type="submit">
                    {saving ? 'Saving...' : 'Save my wishlist'}
                  </button>
                </div>
              </form>
            ) : (
              <p className="rounded-2xl bg-[#f6e8e1] p-4 text-sm text-[#8d4034]">
                Your participant profile could not be loaded.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-7">
          <section className="rounded-[1.75rem] border border-[#ded1be] bg-[#efe5d6] p-6">
            <p className="text-xs font-bold uppercase tracking-[0.17em] text-[#9d4b3c]">
              Invite your people
            </p>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/75 p-3">
              <code className="flex-1 text-center text-lg font-bold tracking-[0.18em] text-[#18392f]">
                {room.code}
              </code>
              <button
                className="rounded-xl bg-[#18392f] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#275346]"
                onClick={copyCode}
                type="button"
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#768078]">
              Share this code privately. New members can join until names are drawn.
            </p>
          </section>

          <section className="rounded-[1.75rem] border border-[#ded1be] bg-white/70 p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.17em] text-[#c74332]">
                  The group
                </p>
                <h2 className="font-display mt-1 text-2xl font-semibold">
                  {participants.length} people
                </h2>
              </div>
              <UsersIcon className="size-6 text-[#c74332]" />
            </div>
            <ul className="divide-y divide-[#e8ddcd]">
              {participants.map((participant) => (
                <li className="flex items-center justify-between gap-4 py-3" key={participant.id}>
                  <span className="font-semibold text-[#315348]">
                    {participant.displayName}
                    {participant.isCurrent && (
                      <span className="ml-2 text-xs font-medium text-[#8b948e]">You</span>
                    )}
                  </span>
                  <span
                    className={`size-2.5 rounded-full ${
                      participant.hasWishes ? 'bg-[#4f9870]' : 'bg-[#d5c5b0]'
                    }`}
                    title={participant.hasWishes ? 'Wishlist ready' : 'Wishlist not started'}
                  />
                </li>
              ))}
            </ul>
          </section>

          {room.isOwner && room.status === 'open' && (
            <section className="rounded-[1.75rem] bg-[#c74332] p-6 text-white">
              <SparkleIcon className="size-7 text-[#ffd2c5]" />
              <h2 className="font-display mt-4 text-3xl font-semibold">Ready for the draw?</h2>
              <p className="mt-2 text-sm leading-6 text-[#ffe3dc]">
                Once drawn, new people can’t join. Everyone will privately see their own match.
              </p>
              <form action={drawNames} className="mt-5">
                <input name="roomID" type="hidden" value={room.id} />
                <button
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3.5 text-sm font-bold text-[#a83b2d] transition hover:bg-[#fff4ef] disabled:opacity-60"
                  disabled={drawing || participants.length < 2}
                  type="submit"
                >
                  {drawing ? 'Drawing names...' : 'Draw names in secret'}
                </button>
              </form>
              {drawState.message && (
                <p className="mt-3 text-sm text-[#fff0eb]" role="status">
                  {drawState.message}
                </p>
              )}
              {participants.length < 2 && (
                <p className="mt-3 text-xs text-[#ffd7cc]">
                  Invite at least one more person first.
                </p>
              )}
            </section>
          )}

          {room.status === 'drawn' && !current?.assignedTo && (
            <section className="rounded-[1.75rem] border border-[#e5c9bd] bg-[#fff5f0] p-6">
              <LockIcon className="size-6 text-[#c74332]" />
              <h2 className="font-display mt-3 text-2xl font-semibold">Your match is sealed</h2>
              <p className="mt-2 text-sm leading-6 text-[#786f68]">
                Refresh the page to reveal your private assignment.
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
