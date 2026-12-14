'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { deleteRoomAction, editRoomAction } from '@/app/(frontend)/actions'
import { themes, type Theme, type Pair } from '@/lib/exchange'
import { TrashIcon } from './Icons'
import Panel, { PanelActions, PanelHeading } from './Panel'
import ChristmasLoader from './ChristmasLoader'

export type RoomDetails = {
  name: string
  date: string | null
  budget: number | null
  message: string
  theme: Theme
  id: string
  code: string
  status: 'open' | 'drawn'
  isOwner: boolean
  version: string
  paused: boolean
  reminder: string
  exclusions: Pair[]
}
type Person = { id: string; displayName: string; isCurrent: boolean }

export function RoomFields({ room }: { room?: RoomDetails }) {
  return (
    <>
      <label>
        <span className="form-label">Room name</span>
        <input
          className="field"
          defaultValue={room?.name}
          name="name"
          minLength={3}
          maxLength={100}
          placeholder="Family Christmas"
          required
        />
      </label>
      <div className="grid grid-cols-1 gap-3 min-[390px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <label className="min-w-0">
          <span className="form-label">Exchange date</span>
          <input
            className="field px-2 sm:px-3.5"
            defaultValue={room?.date?.slice(0, 10)}
            name="exchangeDate"
            type="date"
          />
        </label>
        <label>
          <span className="form-label">Budget ($)</span>
          <input
            className="field"
            defaultValue={room?.budget ?? ''}
            name="budget"
            type="number"
            min="0"
            max="100000"
            step="0.01"
            placeholder="50"
          />
        </label>
      </div>
      <fieldset>
        <legend className="form-label">Holiday theme</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(themes).map(([value, label]) => (
            <label
              key={value}
              data-theme={value}
              className="cursor-pointer border border-rule bg-white/50 px-1 pt-2 pb-1.5 text-center text-xs font-semibold text-cherry transition hover:-translate-y-0.5 has-checked:border-cherry has-checked:bg-cherry/5 has-checked:ring-1 has-checked:ring-cherry has-focus-visible:outline-2"
            >
              <input
                className="sr-only"
                name="theme"
                type="radio"
                value={value}
                defaultChecked={value === (room?.theme ?? 'sleigh')}
              />
              <Image
                width={940}
                height={314}
                alt=""
                src={`/${value}.webp`}
                className="mb-2 h-auto w-full object-contain"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        <span className="form-label">A note for the group</span>
        <textarea
          className="field"
          rows={2}
          defaultValue={room?.message}
          maxLength={600}
          name="message"
          placeholder="Let’s make it a handmade Christmas."
        />
      </label>
    </>
  )
}

export function RoomSettings({ room, people }: { room: RoomDetails; people: Person[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="ink-link min-h-10 text-sm font-bold text-cherry"
      >
        Edit room{room.status === 'open' ? ' & draw rules' : ''}
      </button>
      {open && <Editor room={room} people={people} close={() => setOpen(false)} />}
    </>
  )
}

function Editor({
  room,
  people,
  close,
}: {
  room: RoomDetails
  people: Person[]
  close: () => void
}) {
  const [pairs, setPairs] = useState(room.exclusions)
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [remove, setRemove] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const getName = (id: string) => people.find((p) => p.id === id)?.displayName
  const duplicate = pairs.some((pair) => pair.includes(first) && pair.includes(second))
  useEffect(() => {
    if (!remove) setError('')
  }, [remove])
  useEffect(() => {
    if (!confirmDelete) setError('')
  }, [confirmDelete])
  async function save(data: FormData) {
    setBusy(true)
    setError('')
    data.set('roomID', room.id)
    data.set('version', room.version)
    if (remove) data.set('removeID', remove)
    const result = await editRoomAction({ success: false, message: '' }, data).catch(() => ({
      success: false,
      message: 'Connection lost. Try again.',
    }))
    setBusy(false)
    if (!result.success) return setError(result.message)
    router.refresh()
    close()
  }
  async function removeRoom() {
    setBusy(true)
    setError('')
    const data = new FormData()
    data.set('roomID', room.id)
    const result = await deleteRoomAction({ success: false, message: '' }, data).catch(() => ({
      success: false,
      message: 'Connection lost. Try again.',
    }))
    if (!result.success) {
      setBusy(false)
      return setError(result.message)
    }
    close()
    router.replace('/')
    router.refresh()
  }
  return (
    <Panel wide busy={busy} onClose={close}>
      <PanelHeading
        art="invite"
        title={
          <>
            Room <em className="text-cherry">settings</em>
          </>
        }
      />
      <form
        className="mt-5 grid grid-cols-1 gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!remove && !confirmDelete) void save(new FormData(event.currentTarget))
        }}
      >
        <fieldset
          className="grid min-w-0 grid-cols-1 gap-4"
          disabled={busy || !!remove || confirmDelete}
        >
          <RoomFields room={room} />
          <label>
            <span className="form-label">Group reminder</span>
            <input
              name="reminder"
              defaultValue={room.reminder}
              maxLength={180}
              className="field"
              placeholder="Wrap your gifts by Friday!"
            />
            <span className="mt-1 block text-xs text-muted">
              Appears in everyone’s dashboard and room. Leave blank to clear.
            </span>
          </label>
          {room.status === 'open' && (
            <>
              <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  name="paused"
                  className="size-4 accent-cherry"
                  defaultChecked={room.paused}
                />{' '}
                Pause invitations
              </label>
              <section className="border-t border-rule pt-4">
                <h3 className="font-display text-2xl tracking-tight">Draw restrictions</h3>
                <p className="mt-1 text-sm text-muted">
                  Excluded pairs can’t draw each other. Only you see these rules.
                </p>
                {pairs.map(([a, b], i) => (
                  <div
                    key={`${a}:${b}`}
                    className="mt-3 flex items-center justify-between gap-4 text-sm font-semibold"
                  >
                    <input type="hidden" name="first" value={a} />
                    <input type="hidden" name="second" value={b} />
                    <span>
                      {getName(a)} &amp; {getName(b)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Allow ${getName(a)} and ${getName(b)} to draw each other`}
                      className="min-h-10 shrink-0 text-cherry underline"
                      onClick={() => setPairs(pairs.filter((_, j) => i !== j))}
                    >
                      Allow
                    </button>
                  </div>
                ))}
                {people.length < 4 ? (
                  <p className="mt-3 text-sm italic">
                    You’ll need at least four people to exclude a pair and still give everyone a
                    match.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    {[first, second].map((value, i) => (
                      <select
                        key={i}
                        aria-label={i ? 'Second person' : 'First person'}
                        value={value}
                        onChange={(e) => (i ? setSecond : setFirst)(e.target.value)}
                        className="field min-w-0"
                      >
                        <option value="">{i ? 'Person 2' : 'Person 1'}</option>
                        {people.map((p) => (
                          <option key={p.id} value={p.id} disabled={p.id === (i ? first : second)}>
                            {p.displayName}
                          </option>
                        ))}
                      </select>
                    ))}
                    <button
                      type="button"
                      disabled={
                        !first || !second || first === second || duplicate || pairs.length >= 200
                      }
                      className="border border-cherry px-3 py-2 text-sm font-bold text-cherry hover:bg-cherry/5 max-sm:col-span-2"
                      onClick={() => {
                        setPairs([...pairs, [first, second]])
                        setFirst('')
                        setSecond('')
                      }}
                    >
                      {duplicate ? 'Excluded' : 'Exclude pair'}
                    </button>
                  </div>
                )}
              </section>
              {people.length > 1 && (
                <details className="group border-t border-rule pt-4">
                  <summary className="flex min-h-10 items-center justify-between text-sm font-semibold text-cherry">
                    Manage participants
                    <span
                      aria-hidden="true"
                      className="text-xl transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  {people
                    .filter((p) => !p.isCurrent)
                    .map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-4 text-sm">
                        <span>{p.displayName}</span>
                        <button
                          type="button"
                          onClick={() => setRemove(p.id)}
                          aria-label={`Remove ${p.displayName}`}
                          className="min-h-10 shrink-0 font-semibold text-cherry"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                </details>
              )}
            </>
          )}
          <div className="border-t border-rule pt-4">
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="ink-link inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-cherry"
            >
              <TrashIcon className="size-4" />
              Delete this room
            </button>
          </div>
        </fieldset>
        {remove && (
          <div className="border border-cherry/40 bg-cherry/5 p-4 text-sm" role="alert">
            <p>
              Remove <strong>{getName(remove)}</strong> from the draw? Their rules will be cleared.
              They can rejoin while invitations are open. Unsaved edits will be discarded.
            </p>
            <div className="mt-3 flex gap-5 font-bold">
              <button
                disabled={busy}
                type="button"
                className="text-cherry"
                onClick={() => save(new FormData())}
              >
                Confirm removal
              </button>
              <button autoFocus type="button" disabled={busy} onClick={() => setRemove('')}>
                Cancel
              </button>
            </div>
          </div>
        )}
        {confirmDelete && (
          <div className="border border-cherry/40 bg-cherry/5 p-4 text-sm" role="alert">
            <p>
              Delete <strong>{room.name}</strong>? All participants, wishlists, and Secret Santa
              notes will be permanently removed. This can’t be undone.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-5 font-bold">
              <button
                disabled={busy}
                type="button"
                className="min-h-10 text-cherry"
                onClick={() => void removeRoom()}
              >
                {busy ? <ChristmasLoader label="Deleting…" /> : 'Delete room'}
              </button>
              <button
                autoFocus
                type="button"
                className="min-h-10"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-cherry">
            {error}
          </p>
        )}
        {!remove && !confirmDelete && (
          <PanelActions>
            <button className="primary-button w-full" disabled={busy}>
              {busy ? <ChristmasLoader label="Saving…" /> : 'Save changes'}
            </button>
          </PanelActions>
        )}
      </form>
    </Panel>
  )
}
