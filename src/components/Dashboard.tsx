'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState, useTransition } from 'react'
import { useFormAction } from './useFormAction'
import { useRouter } from 'next/navigation'
import { createRoomAction, joinRoomAction, logoutAction } from '@/app/(frontend)/actions'
import { ArrowIcon, CalendarIcon, GiftIcon, UsersIcon } from './Icons'
import ChristmasLoader from './ChristmasLoader'
import AuthPanel from './AuthPanel'
import Guide from './Guide'
import Masthead from './Masthead'
import Panel, { PanelHeading } from './Panel'
import Santa from './Santa'

type RoomSummary = {
  budget: number | null
  isOwner: boolean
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
  const [leaving, signOut] = useTransition()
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
          <button
            className="ink-link"
            disabled={leaving}
            onClick={() =>
              signOut(async () => {
                await logoutAction()
                router.refresh()
              })
            }
          >
            {leaving ? <ChristmasLoader label="Signing out…" /> : 'Sign out'}
          </button>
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
          <div className="page-width pb-16">
            <div className="arrive flex flex-col-reverse items-center justify-between gap-5 py-9 text-center md:flex-row md:py-12 md:text-left">
              <div className="min-w-0">
                <h1 className="font-display text-5xl leading-[1.05] font-medium tracking-[-.05em] wrap-anywhere sm:text-6xl lg:text-[76px]">
                  Hello, <em className="text-cherry">{viewer.name.split(' ')[0]}!</em>
                </h1>
                {viewer.rooms.length ? (
                  <div className="mt-7">{buttons}</div>
                ) : (
                  <p className="mt-4 text-lg text-muted sm:text-xl">
                    Let’s get your first Secret Santa started.
                  </p>
                )}
              </div>
              <Image
                src="/mailbox.webp"
                alt=""
                width={1280}
                height={680}
                loading="eager"
                className="w-55 shrink-0 transition-transform duration-500 hover:-rotate-2 sm:w-64 md:w-[39%] md:max-w-[460px]"
              />
            </div>
            {viewer.rooms.length ? (
              <Rooms rooms={viewer.rooms} />
            ) : (
              <section className="arrive grid border-y border-cherry/35 [animation-delay:120ms] md:grid-cols-2 md:py-9">
                {(['create', 'join'] as const).map((action) => {
                  const host = action === 'create'
                  return (
                    <button
                      key={action}
                      onClick={() => setIntent(action)}
                      className="group flex items-center gap-5 py-7 text-left not-first:border-dashed not-first:border-cherry/40 max-md:not-first:border-t md:gap-6 md:px-6 md:py-4 md:not-first:border-l lg:px-10"
                    >
                      <Image
                        src={host ? '/present.webp' : '/invite.webp'}
                        width={140}
                        height={140}
                        alt=""
                        className="w-[27%] shrink-0 transition-transform duration-300 group-hover:-translate-y-1 group-hover:-rotate-6"
                      />
                      <span>
                        <span className="flex items-center gap-2 font-display text-2xl font-medium tracking-tight text-cherry sm:text-3xl lg:text-[34px]">
                          {host ? 'Create a room' : 'Join a room'}
                          <ArrowIcon className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
                        </span>
                        <span className="mt-2 block max-w-66 text-[15px] leading-relaxed text-muted sm:text-base">
                          {host
                            ? 'Pick a date, set a budget, and invite your favorite people.'
                            : 'Have an invitation? Enter the code your host sent you.'}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </section>
            )}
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
            <RoomForm
              create={intent === 'create'}
              name={viewer.name}
              onDone={() => setIntent(null)}
            />
          ) : (
            <AuthPanel intent={intent} />
          )}
        </Panel>
      )}
    </>
  )
}

function Rooms({ rooms }: { rooms: RoomSummary[] }) {
  const [filter, setFilter] = useState<'All' | 'Hosting' | 'Joined'>('All')
  const filtered = rooms.filter(
    (room) => filter === 'All' || room.isOwner === (filter === 'Hosting'),
  )
  return (
    <section className="arrive [animation-delay:100ms]">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-cherry/45 pb-4">
        <h2 className="panel-title">
          Your rooms{' '}
          <sup className="font-sans text-base font-semibold text-cherry">{rooms.length}</sup>
        </h2>
        {rooms.some((room) => room.isOwner) && rooms.some((room) => !room.isOwner) && (
          <div
            className="flex gap-6 text-sm font-semibold text-muted"
            role="group"
            aria-label="Filter rooms"
          >
            {(['All', 'Hosting', 'Joined'] as const).map((option) => (
              <button
                key={option}
                aria-pressed={option === filter}
                onClick={() => setFilter(option)}
                className="border-b-2 border-transparent pb-1 transition-colors hover:text-cherry aria-pressed:border-cherry aria-pressed:text-cherry"
              >
                {option}
              </button>
            ))}
          </div>
        )}
      </div>
      <ul key={filter} className="arrive divide-y divide-rule border-b border-rule">
        {filtered.map((room) => {
          const drawn = room.status === 'drawn'
          return (
            <li key={room.id}>
              <Link
                href={`/room/${room.id}`}
                className="group flex items-center gap-4 py-6 transition-colors hover:bg-cherry/[.035] sm:gap-7 sm:px-4"
              >
                <Image
                  src={drawn ? '/present.webp' : '/wishlist.webp'}
                  width={84}
                  height={84}
                  alt=""
                  className="hidden size-20 transition-transform duration-300 group-hover:-rotate-6 sm:block"
                />
                <div className="min-w-0 grow">
                  <p className="caption">
                    {room.isOwner ? 'Hosting' : 'Joined'} ·{' '}
                    {drawn ? 'Names drawn' : 'Collecting wishes'}
                  </p>
                  <h3 className="mt-1.5 font-display text-[28px] leading-tight tracking-tight wrap-anywhere sm:text-4xl">
                    {room.name}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                    <span className="flex items-center gap-2">
                      <CalendarIcon className="size-4 text-cherry" />
                      {room.date
                        ? new Date(room.date).toLocaleDateString('en', {
                            dateStyle: 'medium',
                            timeZone: 'UTC',
                          })
                        : 'No date set'}
                    </span>
                    <span className="flex items-center gap-2">
                      <UsersIcon className="size-4 text-cherry" />
                      {room.memberCount} {room.memberCount === 1 ? 'person' : 'people'}
                    </span>
                    {room.budget !== null && (
                      <span className="flex items-center gap-2">
                        <GiftIcon className="size-4 text-cherry" />${room.budget} budget
                      </span>
                    )}
                  </div>
                </div>
                <span className="flex shrink-0 items-center gap-3 font-semibold text-cherry">
                  <span className="hidden md:block">{drawn ? 'View match' : 'Open room'}</span>
                  <ArrowIcon className="size-6 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function RoomForm({ create, name, onDone }: { create: boolean; name: string; onDone: () => void }) {
  const router = useRouter()
  const { state, onSubmit, busy } = useFormAction(create ? createRoomAction : joinRoomAction)
  useEffect(() => {
    if (!state.roomID) return
    onDone()
    router.push(`/room/${state.roomID}`)
  }, [state.roomID, router, onDone])
  return (
    <div className="arrive">
      <PanelHeading
        art={create ? 'present' : 'invite'}
        title={
          <>
            {create ? 'Create' : 'Join'} a <em className="text-cherry">room</em>
          </>
        }
      >
        {create
          ? 'You’ll get a code to share with your group.'
          : 'Enter the 10-character code from your host.'}
      </PanelHeading>
      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        {create ? (
          <>
            <label>
              <span className="form-label">
                Room name <span className="float-right font-normal text-muted">Required</span>
              </span>
              <input
                className="field"
                name="name"
                minLength={3}
                maxLength={100}
                placeholder="Family Christmas"
                required
              />
            </label>
            <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-3 max-[380px]:grid-cols-1">
              <label className="min-w-0">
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
                className="field min-h-20"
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
                className="field text-center font-mono text-xl font-semibold tracking-[.22em] text-cherry uppercase sm:text-2xl"
                name="code"
                autoComplete="off"
                spellCheck={false}
                minLength={10}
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
        {state.message && !busy && (
          <p className="arrive text-sm text-cherry" role="alert">
            {state.message}
          </p>
        )}
        <button className="primary-button mt-1" disabled={busy}>
          {busy ? (
            <ChristmasLoader label={create ? 'Creating room…' : 'Joining room…'} />
          ) : (
            <>
              {create ? 'Create room' : 'Join room'} <ArrowIcon className="size-5" />
            </>
          )}
        </button>
      </form>
    </div>
  )
}
