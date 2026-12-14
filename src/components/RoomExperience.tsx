'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { drawNamesAction } from '@/app/(frontend)/actions'
import { ArrowIcon, CalendarIcon, GiftIcon, LockIcon, UsersIcon } from './Icons'
import ChristmasLoader from './ChristmasLoader'
import Panel, { PanelHeading } from './Panel'
import Wishlist, { GiftList, type GiftNotes } from './Wishlist'
import { useFormAction } from './useFormAction'

type Participant = {
  assignedTo: (GiftNotes & { displayName: string }) | null
  displayName: string
  hasWishes: boolean
  id: string
  isCurrent: boolean
  preferences: (GiftNotes & { deliveryNotes: string }) | null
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

export default function RoomExperience({
  room,
  participants,
}: {
  room: Room
  participants: Participant[]
}) {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const current = participants.find((p) => p.isCurrent)
  const drawn = room.status === 'drawn'
  const ready = participants.filter((p) => p.hasWishes).length
  const refresh = () => startRefresh(() => router.refresh())

  return (
    <div className="page-width pb-18 wrap-anywhere">
      <section className="arrive grid items-center gap-7 border-b border-cherry/35 py-8 sm:py-11 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
        <div>
          <p className="caption flex items-center gap-2">
            <span className="size-2 rotate-45 bg-cherry" />
            {drawn ? 'Names drawn' : 'Collecting wishes'}
            {room.isOwner && ' · You’re hosting'}
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] font-medium tracking-[-.05em] sm:text-6xl lg:text-[66px]">
            {room.name}
          </h1>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-[15px] font-medium">
            <span className="flex items-center gap-2">
              <CalendarIcon className="size-4.5 text-cherry" />
              {room.date
                ? new Date(room.date).toLocaleDateString('en', {
                    dateStyle: 'long',
                    timeZone: 'UTC',
                  })
                : 'Date not set'}
            </span>
            <span className="flex items-center gap-2">
              <GiftIcon className="size-4.5 text-cherry" />
              {room.budget !== null ? `$${room.budget} budget` : 'No budget set'}
            </span>
            <span className="flex items-center gap-2">
              <UsersIcon className="size-4.5 text-cherry" />
              {participants.length} {participants.length === 1 ? 'person' : 'people'}
            </span>
          </div>
          {room.message && (
            <p className="mt-6 border-l-2 border-cherry/40 pl-4 text-lg leading-relaxed whitespace-pre-wrap text-muted">
              {room.message}
            </p>
          )}
        </div>
        {drawn ? (
          <Match match={current?.assignedTo} refresh={refresh} refreshing={refreshing} />
        ) : (
          <Invitation code={room.code} />
        )}
      </section>
      <div className="arrive mt-8 grid gap-12 [animation-delay:90ms] sm:mt-11 lg:grid-cols-[1.5fr_1fr]">
        {current?.preferences ? (
          <Wishlist
            profile={{
              id: current.id,
              displayName: current.displayName,
              preferences: current.preferences,
            }}
          />
        ) : (
          <p>Your participant profile could not be loaded. Try refreshing the group.</p>
        )}
        <aside className="lg:border-l lg:border-rule lg:pl-10">
          <div className="flex items-center justify-between gap-4">
            <h2 className="panel-title">The group</h2>
            <button
              className="ink-link flex items-center gap-1.5 text-sm font-semibold text-cherry"
              onClick={refresh}
              disabled={refreshing}
            >
              {refreshing ? (
                <ChristmasLoader label="Updating…" />
              ) : (
                <>
                  <svg
                    className="size-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M21 4v7h-7M21 11a9 9 0 1 0-1 5" />
                  </svg>
                  Refresh
                </>
              )}
            </button>
          </div>
          <p className="mt-3 text-sm text-muted">
            {ready} of {participants.length} wishlists started
          </p>
          <progress
            value={ready}
            max={participants.length || 1}
            aria-label="Wishlists started"
            className="mt-2 block h-1.5 w-full overflow-hidden bg-rule/60 text-cherry accent-cherry [&::-moz-progress-bar]:bg-cherry [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-cherry [&::-webkit-progress-value]:transition-[width]"
          />
          <ul className="mt-3 divide-y divide-rule border-b border-rule">
            {participants.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-4">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-cherry/8 font-display text-xl text-cherry italic"
                >
                  {Array.from(p.displayName)[0]?.toUpperCase()}
                </span>
                <span className="grow font-semibold">
                  {p.displayName}
                  {p.isCurrent && (
                    <span className="ml-1.5 text-sm font-normal text-muted">(you)</span>
                  )}
                </span>
                <span
                  className={`flex shrink-0 items-center gap-1 text-sm ${p.hasWishes ? 'text-cherry' : 'text-muted'}`}
                >
                  {p.hasWishes ? (
                    <>
                      <svg
                        viewBox="0 0 20 20"
                        className="size-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="m3 10 4 4L17 4" />
                      </svg>
                      List started
                    </>
                  ) : (
                    'No wishes yet'
                  )}
                </span>
              </li>
            ))}
          </ul>
          {!drawn &&
            (room.isOwner ? (
              <Draw roomID={room.id} count={participants.length} />
            ) : (
              <p className="mt-6 leading-relaxed text-muted">
                Your host will draw names once everyone has joined. Refresh the group to check for
                your match.
              </p>
            ))}
        </aside>
      </div>
    </div>
  )
}

function Invitation({ code }: { code: string }) {
  const [copy, setCopy] = useState('Copy code')
  useEffect(() => {
    if (copy === 'Copy code') return
    const timer = setTimeout(() => setCopy('Copy code'), 3000)
    return () => clearTimeout(timer)
  }, [copy])

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(code)
      setCopy('Code copied!')
    } catch {
      setCopy('Select the code to copy')
    }
  }

  return (
    <div className="group relative flex items-center justify-center gap-4 border border-cherry/40 bg-white/45 px-4 py-6 sm:gap-7">
      <div className="ribbon absolute inset-x-0 top-0 h-1.5" />
      <Image
        src="/invite.webp"
        width={118}
        height={118}
        alt=""
        className="w-[30%] max-w-29 transition-transform duration-300 group-hover:-rotate-6"
      />
      <div className="border-l border-dashed border-cherry/40 pl-4 sm:pl-6">
        <h2 className="caption">Invite code</h2>
        <code className="mt-1 block text-xl font-bold tracking-wider select-all sm:text-2xl">
          {code}
        </code>
        <button
          className="ink-link mt-2 flex items-center gap-2 text-sm font-bold text-cherry"
          onClick={copyInvite}
          aria-live="polite"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="size-4"
            aria-hidden="true"
          >
            <path d="M8 8h12v13H8zM16 5V3H4v13h2" />
          </svg>
          <span key={copy} className="arrive">
            {copy}
          </span>
        </button>
      </div>
    </div>
  )
}

function Draw({ roomID, count }: { roomID: string; count: number }) {
  const router = useRouter()
  const [confirm, setConfirm] = useState(false)
  const { state, busy, onSubmit } = useFormAction(drawNamesAction)
  useEffect(() => {
    if (state.success) router.refresh()
  }, [state.success, router])

  return (
    <div className="mt-7">
      <h3 className="font-display text-[26px] tracking-tight">Ready for the draw?</h3>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
        {count < 2
          ? 'Share your code with at least one more person, then refresh the group.'
          : 'Make sure everyone has joined. You can only draw names once.'}
      </p>
      <button
        className="secondary-button mt-5 w-full"
        disabled={count < 2 || busy}
        onClick={() => setConfirm(true)}
      >
        <GiftIcon className="size-5" /> Draw names
      </button>
      {confirm && (
        <Panel onClose={() => setConfirm(false)} busy={busy}>
          {busy ? (
            <div className="grid min-h-65 place-items-center">
              <h2 id="panel-title">
                <ChristmasLoader large label="Drawing names…" />
              </h2>
            </div>
          ) : (
            <>
              <PanelHeading
                art="present"
                title={
                  <>
                    Draw <em className="text-cherry">names?</em>
                  </>
                }
              >
                All {count} people will get a private match. Nobody else can join after this, and
                the draw can’t be undone.
              </PanelHeading>
              <form onSubmit={onSubmit} className="mt-6 grid gap-4 text-center">
                <input name="roomID" type="hidden" value={roomID} />
                <button className="primary-button w-full">
                  Confirm draw <ArrowIcon className="size-5" />
                </button>
                <button
                  type="button"
                  className="ink-link justify-self-center text-sm font-semibold"
                  onClick={() => setConfirm(false)}
                >
                  Not yet
                </button>
                {state.message && (
                  <p role="alert" className="text-cherry">
                    {state.message}
                  </p>
                )}
              </form>
            </>
          )}
        </Panel>
      )}
    </div>
  )
}

function Match({
  match,
  refresh,
  refreshing,
}: {
  match: Participant['assignedTo'] | undefined
  refresh: () => void
  refreshing: boolean
}) {
  const [revealed, setRevealed] = useState(false)
  useEffect(() => {
    function hideMatch() {
      if (document.hidden) setRevealed(false)
    }
    document.addEventListener('visibilitychange', hideMatch)
    return () => document.removeEventListener('visibilitychange', hideMatch)
  }, [])

  return (
    <div className="flex items-center justify-center gap-4 bg-cherry bg-[url('/paper.svg')] p-6 text-paper outline outline-offset-[-7px] outline-paper/55 sm:gap-6">
      <Image
        width={120}
        height={120}
        src="/present.webp"
        alt=""
        className="w-[30%] max-w-30 brightness-0 invert"
      />
      <div>
        <p className="caption flex items-center gap-1.5 text-paper">
          <LockIcon className="size-4 shrink-0" />
          For your eyes only
        </p>
        <h2 className="my-2 font-display text-3xl leading-tight tracking-tight">
          Your secret match
        </h2>
        <button
          className="mt-1 flex items-center gap-2 border-b border-paper py-1 text-sm font-bold transition-transform hover:translate-x-1 focus-visible:outline-paper"
          onClick={() => (match ? setRevealed(true) : refresh())}
          disabled={refreshing}
          aria-haspopup={match ? 'dialog' : undefined}
        >
          {refreshing ? (
            <ChristmasLoader label="Updating…" />
          ) : (
            <>
              {match ? 'Reveal my match' : 'Refresh match'}
              <ArrowIcon className="size-4" />
            </>
          )}
        </button>
      </div>
      {revealed && match && (
        <Panel onClose={() => setRevealed(false)}>
          <PanelHeading
            art="present"
            title={
              <>
                <span className="caption mb-2 block">You’re giving to</span>
                <em className="block text-5xl text-cherry">{match.displayName}</em>
              </>
            }
          />
          <div className="arrive mt-6 border-t border-dashed border-cherry/40 pt-6 text-ink [animation-delay:140ms]">
            {match.wishes || match.favorites || match.avoid ? (
              <GiftList notes={match} />
            ) : (
              <p className="text-center text-muted">
                No gift ideas yet. Check back when they’ve added their wishes.
              </p>
            )}
          </div>
          <button className="secondary-button mt-7 w-full" onClick={() => setRevealed(false)}>
            <LockIcon className="size-4" />
            Hide match
          </button>
        </Panel>
      )}
    </div>
  )
}
