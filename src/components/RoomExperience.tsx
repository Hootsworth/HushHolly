'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { drawNamesAction, sendDrawEmailsAction } from '@/app/(frontend)/actions'
import { ArrowIcon, CalendarIcon, GiftIcon, LockIcon, MailIcon, UsersIcon } from './Icons'
import ChristmasLoader from './ChristmasLoader'
import Panel, { PanelHeading } from './Panel'
import Wishlist, { GiftList, type GiftNotes } from './Wishlist'
import { RoomSettings, type RoomDetails } from './RoomSettings'
import Invitation from './Invitation'
import { Questions } from './SantaMail'
import { GiftTag, Snowfall } from './GiftTag'
import MatchEnvelope from './MatchEnvelope'
import { useFormAction } from './useFormAction'

type Participant = {
  assignedTo: (GiftNotes & { displayName: string }) | null
  displayName: string
  hasWishes: boolean
  id: string
  isCurrent: boolean
  preferences: (GiftNotes & { deliveryNotes: string }) | null
}

export default function RoomExperience({
  room,
  participants,
  autoReveal = false,
}: {
  room: RoomDetails
  participants: Participant[]
  autoReveal?: boolean
}) {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const current = participants.find((p) => p.isCurrent)
  const drawn = room.status === 'drawn'
  const ready = participants.filter((p) => p.hasWishes).length
  const refresh = () => startRefresh(() => router.refresh())

  return (
    <div data-theme={room.theme} className="page-width pb-18 wrap-anywhere">
      <section className="arrive grid grid-cols-1 items-center gap-5 border-b border-cherry/35 py-7 sm:gap-7 sm:py-11 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
        <div>
          <p className="caption flex items-center gap-2">
            <span className="size-2 rotate-45 bg-cherry" />
            {drawn ? 'Names drawn' : 'Collecting wishes'}
            {room.isOwner && ' · You’re hosting'}
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.5rem,11vw,3rem)] leading-[1.05] font-medium tracking-[-.05em] text-balance sm:text-6xl lg:text-[66px]">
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
            <a
              href="#group"
              className="flex items-center gap-2 underline decoration-cherry/40 underline-offset-4 hover:text-cherry"
            >
              <UsersIcon className="size-4.5 text-cherry" />
              {participants.length} {participants.length === 1 ? 'person' : 'people'}
            </a>
          </div>
          {room.message && (
            <p className="mt-6 border-l-2 border-cherry/40 pl-4 text-lg leading-relaxed whitespace-pre-wrap text-muted">
              {room.message}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-start gap-x-6 empty:hidden">
            {room.isOwner && <RoomSettings room={room} people={participants} />}
          </div>
          {room.reminder && (
            <div className="mt-4 bg-cherry/5 px-4 py-3 text-sm text-cherry">
              <strong>Host reminder:</strong> {room.reminder}
            </div>
          )}
        </div>
        <div className="mx-auto grid w-full max-w-112 grid-cols-1 gap-4">
          <Image
            width={940}
            height={314}
            src={`/${room.theme}.webp`}
            className="mx-auto h-auto w-full max-w-80 object-contain lg:max-w-none"
            loading="eager"
            alt=""
          />
          {drawn ? (
            <Match
              room={room}
              match={current?.assignedTo}
              refresh={refresh}
              refreshing={refreshing}
              autoReveal={autoReveal}
            />
          ) : (
            <Invitation code={room.code} name={room.name} paused={room.paused} />
          )}
        </div>
      </section>
      <div className="arrive mt-8 grid grid-cols-1 gap-12 [animation-delay:90ms] sm:mt-11 lg:grid-cols-[1.5fr_1fr]">
        {current?.preferences ? (
          <div className="min-w-0">
            {drawn && <Questions questions={current.preferences.mail.questions} roomID={room.id} />}
            <Wishlist
              profile={{
                id: current.id,
                displayName: current.displayName,
                preferences: current.preferences,
              }}
            />
          </div>
        ) : (
          <p>Your participant profile could not be loaded. Try refreshing the group.</p>
        )}
        <aside id="group" tabIndex={-1} className="scroll-mt-6 lg:border-l lg:border-rule lg:pl-10">
          <div className="flex items-center justify-between gap-4">
            <h2 className="panel-title">The group</h2>
            <button
              className="ink-link flex min-h-10 shrink-0 items-center gap-1.5 text-sm font-semibold text-cherry"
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
          <ul className="mt-3 max-h-[22rem] divide-y divide-rule overflow-y-auto border-b border-rule">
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
          {!drawn ? (
            room.isOwner ? (
              <Draw
                roomID={room.id}
                count={participants.length}
                ready={ready}
                paused={room.paused}
              />
            ) : (
              <p className="mt-6 leading-relaxed text-muted">
                Your host will draw names once everyone has joined. Refresh the group to check for
                your match.
              </p>
            )
          ) : (
            room.isOwner && <NotifyGroup roomID={room.id} count={participants.length} />
          )}
        </aside>
      </div>
    </div>
  )
}

function Draw({
  roomID,
  count,
  ready,
  paused,
}: {
  roomID: string
  count: number
  ready: number
  paused: boolean
}) {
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
          ? paused
            ? 'Reopen invitations in room settings to add another person.'
            : 'Share your invite link with at least one more person, then refresh the group.'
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
                {count === 2
                  ? 'With two people, you’ll draw each other.'
                  : `All ${count} people will get a private match.`}{' '}
                This closes invitations and can’t be undone.
              </PanelHeading>
              <form onSubmit={onSubmit} className="mt-6 grid gap-4 text-center">
                {ready < count && (
                  <p className="rounded-sm bg-cherry/5 p-3 text-sm text-muted">
                    {count - ready} {count - ready === 1 ? 'person hasn’t' : 'people haven’t'}{' '}
                    started a wishlist yet. They can still add ideas after the draw.
                  </p>
                )}
                <input name="roomID" type="hidden" value={roomID} />
                <input name="count" type="hidden" value={count} />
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
  room,
  match,
  refresh,
  refreshing,
  autoReveal = false,
}: {
  room: RoomDetails
  match: Participant['assignedTo'] | undefined
  refresh: () => void
  refreshing: boolean
  autoReveal?: boolean
}) {
  const [open, setOpen] = useState(Boolean(autoReveal && match))
  const [unwrapped, setUnwrapped] = useState(false)

  function closeMatch() {
    setOpen(false)
    setUnwrapped(false)
  }

  useEffect(() => {
    if (autoReveal && match) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [autoReveal, match])

  useEffect(() => {
    function hideMatch() {
      if (document.hidden) {
        setOpen(false)
        setUnwrapped(false)
      }
    }
    document.addEventListener('visibilitychange', hideMatch)
    return () => document.removeEventListener('visibilitychange', hideMatch)
  }, [])

  return (
    <div className="flex items-center justify-center gap-4 bg-cherry bg-[url('/paper.svg')] p-5 text-paper outline outline-offset-[-7px] outline-paper/55 sm:gap-5 sm:p-6">
      <Image
        width={120}
        height={120}
        src="/present.webp"
        alt=""
        className="h-auto w-[21%] max-w-22 shrink-0 brightness-0! invert!"
      />
      <div>
        <p className="caption flex items-center gap-1.5 tracking-[.08em] text-paper max-[370px]:text-[10px]">
          <LockIcon className="size-4 shrink-0" />
          For your eyes only
        </p>
        <h2 className="mt-2 font-display text-[26px] leading-tight tracking-tight text-balance sm:text-3xl">
          Your secret match
        </h2>
        <button
          className="mt-1 flex min-h-10 items-center gap-2 border-b border-paper py-1 text-sm font-bold transition-transform hover:translate-x-1 focus-visible:outline-paper"
          onClick={() => {
            if (!match) return refresh()
            setUnwrapped(false)
            setOpen(true)
          }}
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
      {open && match && (
        <Panel wide onClose={closeMatch}>
          {unwrapped ? (
            <>
              <Snowfall />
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
                {match.links.length || match.wishes || match.favorites || match.avoid ? (
                  <GiftList notes={match} roomID={room.id} />
                ) : (
                  <p className="text-center text-muted">
                    No gift ideas yet. Check back when they’ve added their wishes.
                  </p>
                )}
              </div>
              <Questions asking roomID={room.id} questions={match.mail.questions} />
              <GiftTag name={match.displayName} theme={room.theme} />
              <button className="secondary-button mt-5 w-full" onClick={closeMatch}>
                <LockIcon className="size-4" />
                Hide match
              </button>
            </>
          ) : (
            <MatchEnvelope roomName={room.name} onUnwrap={() => setUnwrapped(true)} />
          )}
        </Panel>
      )}
    </div>
  )
}

function NotifyGroup({ roomID, count }: { roomID: string; count: number }) {
  const [confirm, setConfirm] = useState(false)
  const [busy, start] = useTransition()
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  function openConfirm() {
    setError('')
    setConfirm(true)
  }

  return (
    <div className="mt-7">
      <h3 className="font-display text-[26px] tracking-tight">Send match emails</h3>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
        Email everyone a private link to unwrap their match and see their wishlist.
      </p>
      <button
        type="button"
        className="secondary-button mt-5 w-full"
        disabled={busy}
        onClick={openConfirm}
      >
        <MailIcon className="size-5" /> Send match emails
      </button>
      {notice && (
        <p role="status" className="arrive mt-3 text-sm font-semibold text-cherry">
          {notice}
        </p>
      )}
      {confirm && (
        <Panel onClose={() => setConfirm(false)} busy={busy}>
          <PanelHeading
            art="invite"
            title={
              <>
                Send match <em className="text-cherry">emails?</em>
              </>
            }
          >
            All {count} {count === 1 ? 'person' : 'people'} will receive an email with a private
            link to reveal their Secret Santa match.
          </PanelHeading>
          <form
            aria-busy={busy}
            className="mt-6 grid gap-4 text-center"
            onSubmit={(event) => {
              event.preventDefault()
              if (busy) return
              const data = new FormData(event.currentTarget)
              setError('')
              setNotice('')
              start(async () => {
                const res = await sendDrawEmailsAction({ success: false, message: '' }, data).catch(
                  () => ({
                    success: false,
                    message: 'Connection lost. Check your connection and try again.',
                  }),
                )
                if (!res.success) {
                  setError(res.message)
                  return
                }
                setNotice(res.message)
                setConfirm(false)
              })
            }}
          >
            <input name="roomID" type="hidden" value={roomID} />
            <button className="primary-button w-full" disabled={busy}>
              {busy ? <ChristmasLoader label="Sending emails…" /> : 'Send emails'}
            </button>
            <button
              type="button"
              disabled={busy}
              className="ink-link justify-self-center text-sm font-semibold"
              onClick={() => setConfirm(false)}
            >
              Cancel
            </button>
            {error && (
              <p role="alert" className="text-sm text-cherry">
                {error}
              </p>
            )}
          </form>
        </Panel>
      )}
    </div>
  )
}
