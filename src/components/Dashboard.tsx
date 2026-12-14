'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createRoomAction, joinRoomAction, logoutAction } from '@/app/(frontend)/actions'
import { ArrowIcon, CalendarIcon, GiftIcon, UsersIcon } from './Icons'
import AuthPanel from './AuthPanel'
import Guide from './Guide'
import Masthead from './Masthead'
import Panel from './Panel'
import Santa from './Santa'

type RoomSummary = {
  date: string | null
  id: string
  memberCount: number
  name: string
  status: 'open' | 'drawn'
}

type Intent = 'create' | 'join' | 'login'

export default function Dashboard({
  viewer,
}: {
  viewer: { name: string; rooms: RoomSummary[] } | null
}) {
  const [intent, setIntent] = useState<Intent | null>(null)
  const router = useRouter()
  const signedIn = !!viewer
  useEffect(() => {
    if (signedIn && intent === 'login') setIntent(null)
  }, [signedIn, intent])

  const buttons = (
    <div className="arrive flex flex-wrap justify-center gap-3 [animation-delay:170ms] md:justify-start lg:gap-4">
      <button className="primary-button" onClick={() => setIntent('create')}>
        <GiftIcon className="size-5" /> Create a room
      </button>
      <button className="secondary-button" onClick={() => setIntent('join')}>
        <UsersIcon className="size-5" /> Join a room
      </button>
    </div>
  )

  return (
    <>
      <Masthead>
        {viewer ? (
          <form
            action={async () => {
              await logoutAction()
              router.refresh()
            }}
          >
            <button className="ink-link">Sign out</button>
          </form>
        ) : (
          <>
            <a className="ink-link" href="#how-it-works">
              How it works
            </a>
            <a className="ink-link hidden sm:block" href="#faq">
              FAQ
            </a>
            <button
              className="secondary-button min-h-10 gap-2 px-3.5 py-2 sm:min-h-11 sm:px-6"
              onClick={() => setIntent('login')}
            >
              Sign in <ArrowIcon className="hidden size-[18px] sm:block" />
            </button>
          </>
        )}
      </Masthead>
      <main>
        {viewer ? (
          <div className="page-width py-12 md:py-18">
            <div className="arrive flex flex-col items-center justify-between gap-7 text-center md:flex-row md:text-left">
              <h1 className="min-w-0 font-display text-5xl font-medium tracking-[-.05em] wrap-anywhere md:text-6xl">
                Hello, <em className="text-cherry">{viewer.name.split(' ')[0]}!</em>
              </h1>
              <div className="shrink-0">{buttons}</div>
            </div>
            <Rooms rooms={viewer.rooms} />
          </div>
        ) : (
          <>
            <section className="page-width grid items-center gap-10 pt-12 pb-14 text-center md:grid-cols-[51%_49%] md:gap-0 md:pt-[clamp(3rem,4.6vw,4.8rem)] md:pb-[clamp(3.8rem,5.6vw,6rem)] md:text-left">
              <div>
                <h1 className="arrive font-display text-[min(14.1vw,5.7rem)] leading-[1.02] font-medium tracking-[-.045em] md:text-[min(7.5vw,6.55rem)]">
                  Secret Santa,
                  <br />
                  <em className="text-cherry">
                    made{' '}
                    <span className="relative inline-block">
                      simple.
                      <svg
                        className="absolute -bottom-[.17em] left-0 w-full overflow-visible"
                        viewBox="0 0 280 25"
                        aria-hidden="true"
                      >
                        <path
                          className="underline-stroke"
                          fill="currentColor"
                          d="M1 20Q113-10 267 8Q281 11 275 14C181 6 85 10 1 22Z"
                        />
                      </svg>
                    </span>
                  </em>
                </h1>
                <p className="arrive mx-auto mt-8 mb-7 max-w-[26em] text-[17px] leading-[1.55] text-muted [animation-delay:90ms] md:mx-0 md:max-w-[94%] lg:mt-10 lg:mb-9 lg:max-w-[23em] lg:text-[20px]">
                  Bring your people together, share wishlists, and draw names in secret. We’ll keep
                  the surprise.
                </p>
                {buttons}
              </div>
              <Santa />
            </section>
            <Guide />
          </>
        )}
      </main>
      {intent && !(viewer && intent === 'login') && (
        <Panel onClose={() => setIntent(null)}>
          {viewer ? (
            <RoomForm create={intent === 'create'} name={viewer.name} />
          ) : (
            <AuthPanel intent={intent} />
          )}
        </Panel>
      )}
    </>
  )
}

function Rooms({ rooms }: { rooms: RoomSummary[] }) {
  return (
    <section className="arrive mt-14 border-t border-rule pt-9 [animation-delay:110ms]">
      <h2 className="panel-title">
        Your rooms <span className="ml-1 text-cherry italic">({rooms.length})</span>
      </h2>
      {rooms.length ? (
        <ul className="mt-8 divide-y divide-rule border-y border-rule">
          {rooms.map((room) => (
            <li key={room.id}>
              <Link
                href={`/room/${room.id}`}
                className="group flex items-center gap-4 py-6 transition-colors hover:bg-cherry/5 sm:gap-8 sm:px-4"
              >
                <Image
                  src={room.status === 'drawn' ? '/present.webp' : '/invite.webp'}
                  alt=""
                  width={72}
                  height={72}
                  className="w-14 transition-transform group-hover:-rotate-6 sm:w-18"
                />
                <div className="flex flex-1 flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="caption">
                      {room.status === 'drawn' ? 'Names drawn' : 'Collecting wishes'}
                    </p>
                    <h3 className="mt-1 font-display text-2xl tracking-tight wrap-anywhere sm:text-3xl">
                      {room.name}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-muted md:gap-8">
                    <span className="flex items-center gap-2">
                      <UsersIcon className="size-4" />
                      {room.memberCount}
                    </span>
                    <span className="flex items-center gap-2">
                      <CalendarIcon className="size-4" />
                      {room.date
                        ? new Date(room.date).toLocaleDateString('en', {
                            dateStyle: 'medium',
                            timeZone: 'UTC',
                          })
                        : 'No date set'}
                    </span>
                  </div>
                </div>
                <ArrowIcon className="size-6 text-cherry transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mx-auto mt-10 max-w-sm text-center">
          <Image src="/invite.webp" alt="" className="mx-auto" width={145} height={145} />
          <h3 className="mt-3 font-display text-3xl tracking-tight">Your first exchange</h3>
          <p className="mt-3 leading-relaxed text-muted">
            Create a room to invite your group, or join one with a code from your host.
          </p>
        </div>
      )}
    </section>
  )
}

function RoomForm({ create, name }: { create: boolean; name: string }) {
  const router = useRouter()
  const [state, submit, pending] = useActionState(create ? createRoomAction : joinRoomAction, {
    success: false,
    message: '',
  })
  useEffect(() => {
    if (state.roomID) router.push(`/room/${state.roomID}`)
  }, [state.roomID, router])
  return (
    <div className="arrive">
      <h2 className="panel-title" id="panel-title">
        {create ? 'Create a room' : 'Join a room'}
      </h2>
      <form action={submit} className="mt-7 grid gap-5">
        {create ? (
          <>
            <label>
              <span className="form-label">Room name</span>
              <input
                className="field"
                name="name"
                minLength={3}
                maxLength={100}
                placeholder="Family Christmas"
                required
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="form-label">Exchange date</span>
                <input className="field" name="exchangeDate" type="date" />
              </label>
              <label>
                <span className="form-label">Budget ($)</span>
                <input
                  className="field"
                  name="budget"
                  type="number"
                  min="0"
                  max="100000"
                  placeholder="50"
                />
              </label>
            </div>
            <label>
              <span className="form-label">A note for the group</span>
              <textarea
                className="field min-h-24"
                maxLength={600}
                name="message"
                placeholder="Let’s make it a handmade Christmas."
              />
            </label>
          </>
        ) : (
          <>
            <label>
              <span className="form-label">Invite code</span>
              <input
                className="field font-mono tracking-widest uppercase"
                name="code"
                maxLength={10}
                autoCapitalize="characters"
                placeholder="A1B2C3D4E5"
                required
              />
            </label>
            <label>
              <span className="form-label">Your name in this room</span>
              <input
                className="field"
                name="displayName"
                minLength={2}
                maxLength={80}
                defaultValue={name}
                required
              />
            </label>
          </>
        )}
        {state.message && (
          <p className="arrive text-sm text-cherry" role="status">
            {state.message}
          </p>
        )}
        <button className="primary-button" disabled={pending || state.success}>
          {pending || state.success ? 'Just a moment…' : create ? 'Create room' : 'Join room'}
          <ArrowIcon className="size-5" />
        </button>
      </form>
    </div>
  )
}
