'use client'

import Link from 'next/link'
import { useActionState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  createRoomAction,
  joinRoomAction,
  logoutAction,
  type ActionState,
} from '@/app/(frontend)/actions'
import { ArrowIcon, CalendarIcon, GiftIcon, SparkleIcon, UsersIcon } from '@/components/Icons'

type RoomSummary = {
  code: string
  date: string | null
  id: string
  memberCount: number
  name: string
  status: 'open' | 'drawn'
}

const initialState: ActionState = { success: false, message: '' }

function formatDate(value: string | null) {
  if (!value) return 'Date not set'
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

export default function Dashboard({ name, rooms }: { name: string; rooms: RoomSummary[] }) {
  const router = useRouter()
  const [createState, createRoom, creating] = useActionState(createRoomAction, initialState)
  const [joinState, joinRoom, joining] = useActionState(joinRoomAction, initialState)

  useEffect(() => {
    const roomID = createState.roomID || joinState.roomID
    if (roomID) router.push(`/room/${roomID}`)
  }, [createState.roomID, joinState.roomID, router])

  return (
    <main className="min-h-screen bg-[#f7f1e7] text-[#18392f]">
      <header className="border-b border-[#ded1be] bg-[#f7f1e7]/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Link className="flex items-center gap-3" href="/">
            <span className="grid size-10 place-items-center rounded-full bg-[#c74332] text-white">
              <GiftIcon className="size-5" />
            </span>
            <span className="font-display text-2xl font-semibold">Mistle</span>
          </Link>
          <form
            action={async () => {
              await logoutAction()
              router.refresh()
            }}
          >
            <button
              className="text-sm font-bold text-[#61756b] transition hover:text-[#c74332]"
              type="submit"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10 lg:px-10 lg:py-14">
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#c74332]">
              <SparkleIcon className="size-4" /> Your exchanges
            </p>
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              Good to see you, {name.split(' ')[0]}.
            </h1>
          </div>
          <p className="max-w-sm leading-7 text-[#65786f]">
            Create a new tradition or use an invite code to join your people.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <form
            action={createRoom}
            className="rounded-[1.75rem] bg-[#18392f] p-6 text-white shadow-xl shadow-[#18392f]/10 sm:p-8"
          >
            <div className="mb-7 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#efb8a7]">
                  Host an exchange
                </p>
                <h2 className="font-display mt-2 text-3xl font-semibold">Create a room</h2>
              </div>
              <GiftIcon className="size-7 text-[#efb8a7]" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="form-label-light">Room name</span>
                <input
                  className="field-dark"
                  maxLength={100}
                  name="name"
                  placeholder="The Anderson Exchange"
                  required
                />
              </label>
              <label>
                <span className="form-label-light">Exchange date</span>
                <input className="field-dark" name="exchangeDate" type="date" />
              </label>
              <label>
                <span className="form-label-light">Budget</span>
                <input
                  className="field-dark"
                  min="0"
                  name="budget"
                  placeholder="$50"
                  type="number"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="form-label-light">A note for the group</span>
                <textarea
                  className="field-dark min-h-24 resize-none"
                  maxLength={600}
                  name="message"
                  placeholder="Cozy gifts, handmade surprises, and no peeking."
                />
              </label>
            </div>
            {createState.message && !createState.success && (
              <p className="mt-4 text-sm text-[#ffc4b4]" role="status">
                {createState.message}
              </p>
            )}
            <button
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#c74332] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#db513f] disabled:opacity-60"
              disabled={creating}
              type="submit"
            >
              {creating ? 'Creating...' : 'Create room'}
              <ArrowIcon className="size-4" />
            </button>
          </form>

          <form
            action={joinRoom}
            className="rounded-[1.75rem] border border-[#ddcfbc] bg-white/75 p-6 shadow-xl shadow-[#6f5a3c]/5 sm:p-8"
          >
            <div className="mb-7 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c74332]">
                  Have an invite?
                </p>
                <h2 className="font-display mt-2 text-3xl font-semibold">Join a room</h2>
              </div>
              <UsersIcon className="size-7 text-[#c74332]" />
            </div>
            <div className="space-y-4">
              <label className="block">
                <span className="form-label">Invite code</span>
                <input
                  autoCapitalize="characters"
                  className="field font-mono uppercase tracking-[0.16em]"
                  maxLength={10}
                  name="code"
                  placeholder="A1B2C3D4E5"
                  required
                />
              </label>
              <label className="block">
                <span className="form-label">Your name in this room</span>
                <input
                  className="field"
                  defaultValue={name}
                  maxLength={80}
                  name="displayName"
                  required
                />
              </label>
            </div>
            {joinState.message && !joinState.success && (
              <p className="mt-4 text-sm text-[#a14335]" role="status">
                {joinState.message}
              </p>
            )}
            <button className="secondary-button mt-5 w-full" disabled={joining} type="submit">
              {joining ? 'Joining...' : 'Join room'}
              <ArrowIcon className="size-4" />
            </button>
          </form>
        </div>

        <section className="mt-14">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Your rooms</h2>
            <span className="text-sm font-semibold text-[#7d887f]">{rooms.length} total</span>
          </div>
          {rooms.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {rooms.map((room) => (
                <Link
                  className="group rounded-3xl border border-[#ded1be] bg-white/70 p-5 transition hover:-translate-y-1 hover:border-[#c74332]/40 hover:shadow-xl hover:shadow-[#735d3d]/8"
                  href={`/room/${room.id}`}
                  key={room.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                        room.status === 'drawn'
                          ? 'bg-[#dcebe2] text-[#256047]'
                          : 'bg-[#f6e4dc] text-[#a34234]'
                      }`}
                    >
                      {room.status === 'drawn' ? 'Names drawn' : 'Collecting wishes'}
                    </span>
                    <ArrowIcon className="size-5 text-[#9a9f98] transition group-hover:translate-x-1 group-hover:text-[#c74332]" />
                  </div>
                  <h3 className="font-display mt-5 text-2xl font-semibold">{room.name}</h3>
                  <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-[#6a7b72]">
                    <span className="flex items-center gap-2">
                      <UsersIcon className="size-4" /> {room.memberCount}
                    </span>
                    <span className="flex items-center gap-2">
                      <CalendarIcon className="size-4" /> {formatDate(room.date)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#cdbda6] px-6 py-12 text-center">
              <GiftIcon className="mx-auto size-8 text-[#c74332]" />
              <p className="font-display mt-4 text-xl font-semibold">
                Your first exchange starts here
              </p>
              <p className="mt-2 text-sm text-[#708077]">
                Create a room above or ask a friend for their invite code.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
