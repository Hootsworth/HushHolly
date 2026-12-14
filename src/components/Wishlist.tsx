'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { updatePreferencesAction } from '@/app/(frontend)/actions'
import { useFormAction } from './useFormAction'
import ChristmasLoader from './ChristmasLoader'
import { ArrowIcon, LockIcon } from './Icons'
import Panel, { PanelActions, PanelHeading } from './Panel'

import { Products, LinkEditor } from './GiftLinks'
import { ReactionRow } from './SantaMail'
import type { Mail, Wish } from '@/lib/exchange'

export type GiftNotes = {
  links: Wish[]
  mail: Mail
  wishes: string
  favorites: string
  avoid: string
}

type Preferences = GiftNotes & { deliveryNotes: string }
type Profile = { id: string; displayName: string; preferences: Preferences }

const prompts = [
  ['wishes', 'Gift ideas', 'A book on pottery, a pair of wool socks…', 1200],
  ['favorites', 'Favorites', 'Colors, snacks, hobbies…', 800],
  ['avoid', 'Best to avoid', 'Allergies or things you own…', 800],
] as const

export function GiftList({ notes, roomID }: { notes: GiftNotes; roomID?: string }) {
  return (
    <>
      {roomID && (notes.links.length > 0 || notes.wishes) && (
        <p className="mb-4 text-sm text-muted">
          Your reactions are anonymous. Tap again to remove one.
        </p>
      )}
      <dl className="space-y-5 wrap-anywhere">
        {prompts.map(
          ([key, label]) =>
            notes[key] && (
              <div key={key}>
                <dt className="caption">{label}</dt>
                <dd className="mt-1 leading-7 whitespace-pre-wrap">
                  {notes[key]}
                  {key === 'wishes' && (
                    <ReactionRow
                      item="wishes"
                      roomID={roomID}
                      value={notes.mail.reactions.wishes}
                    />
                  )}
                </dd>
              </div>
            ),
        )}
      </dl>
      <Products links={notes.links} roomID={roomID} mail={notes.mail} />
    </>
  )
}

export default function Wishlist({ profile }: { profile: Profile }) {
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const { preferences, displayName } = profile
  const hasIdeas = Boolean(
    preferences.links.length || preferences.wishes || preferences.favorites || preferences.avoid,
  )
  const started = hasIdeas || Boolean(preferences.deliveryNotes)
  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(() => setSaved(false), 3500)
    return () => clearTimeout(timer)
  }, [saved])

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="panel-title">Your wishlist</h2>
        {saved && (
          <span className="arrive text-sm font-semibold text-cherry" role="status">
            Wishlist saved
          </span>
        )}
        {started && (
          <button
            className="ink-link flex min-h-10 items-center gap-1 text-sm font-bold text-cherry"
            onClick={() => setEditing(true)}
          >
            Edit wishlist <ArrowIcon className="size-4" />
          </button>
        )}
      </div>
      <div className="relative border border-rule bg-white/45 px-4 py-7 shadow-[4px_4px_0_var(--color-paper),5px_5px_0_var(--color-rule)] min-[380px]:px-6 sm:px-9 sm:py-9">
        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="font-display text-[clamp(1.75rem,8.8vw,2.125rem)] leading-tight tracking-tight text-cherry italic sm:text-[42px]">
            Dear Santa,
          </p>
          <Image
            src="/wishlist.webp"
            alt=""
            width={104}
            height={104}
            className="-my-4 h-auto w-[24%] max-w-24 rotate-6 transition-transform duration-300 hover:rotate-0"
          />
        </div>
        {started ? (
          <div className="arrive">
            {hasIdeas ? (
              <GiftList notes={preferences} />
            ) : (
              <p className="text-muted">
                Your private notes are saved. Edit your wishlist to add ideas your Santa can see.
              </p>
            )}
            <p className="mt-6 border-t border-rule pt-4 font-display text-2xl text-cherry italic">
              From, {displayName}
            </p>
            {preferences.deliveryNotes && (
              <details className="mt-6 border-t border-dashed border-rule pt-4 text-sm text-muted">
                <summary className="flex items-center gap-2 font-medium hover:text-cherry">
                  <LockIcon className="size-4" /> Private notes (only you)
                </summary>
                <p className="arrive mt-3 whitespace-pre-wrap">{preferences.deliveryNotes}</p>
              </details>
            )}
          </div>
        ) : (
          <>
            <p className="max-w-105 text-[17px] leading-7 text-muted">
              What would you love to unwrap? Give your Secret Santa a few ideas, from favorite
              treats to things to avoid.
            </p>
            <div className="my-6 h-8 border-y border-rule/80" aria-hidden="true" />
            <button className="primary-button" onClick={() => setEditing(true)}>
              Write my wishlist <ArrowIcon className="size-5" />
            </button>
          </>
        )}
      </div>
      {editing && (
        <WishlistEditor
          profile={profile}
          onClose={(success) => {
            setEditing(false)
            setSaved(success)
          }}
        />
      )}
    </section>
  )
}

function WishlistEditor({
  profile,
  onClose,
}: {
  profile: Profile
  onClose: (saved: boolean) => void
}) {
  const router = useRouter()
  const { state, busy, onSubmit } = useFormAction(updatePreferencesAction)
  useEffect(() => {
    if (!state.success) return
    router.refresh()
    onClose(true)
  }, [state.success, router, onClose])

  return (
    <Panel wide busy={busy} onClose={() => onClose(false)}>
      <PanelHeading
        art="wishlist"
        title={
          <>
            Your <em className="text-cherry">wishlist</em>
          </>
        }
      />
      <form className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
        <input name="participantID" type="hidden" value={profile.id} />
        <label className="sm:col-span-2">
          <span className="form-label">Your name in this room</span>
          <input
            className="field"
            defaultValue={profile.displayName}
            maxLength={80}
            name="displayName"
            required
          />
        </label>
        {prompts.map(([key, label, placeholder, max]) => (
          <label key={key} className={key === 'wishes' ? 'sm:col-span-2' : ''}>
            <span className="form-label">{label}</span>
            <textarea
              className="field"
              rows={key === 'wishes' ? 3 : 2}
              name={key}
              defaultValue={profile.preferences[key]}
              maxLength={max}
              placeholder={placeholder}
            />
          </label>
        ))}
        <LinkEditor initial={profile.preferences.links} />
        <details
          className="group border-y border-rule py-3 text-sm sm:col-span-2"
          open={Boolean(profile.preferences.deliveryNotes)}
        >
          <summary className="flex items-center gap-2 font-semibold">
            <LockIcon className="size-4 text-cherry" />
            Private notes (only you)
            <span
              className="ml-auto text-xl leading-none text-cherry transition-transform group-open:rotate-45"
              aria-hidden="true"
            >
              +
            </span>
          </summary>
          <textarea
            aria-label="Private notes"
            className="field mt-3"
            name="deliveryNotes"
            defaultValue={profile.preferences.deliveryNotes}
            maxLength={500}
            placeholder="A delivery reminder for yourself…"
          />
        </details>
        {state.message && !busy && (
          <p role="alert" className="text-sm text-cherry sm:col-span-2">
            {state.message}
          </p>
        )}
        <PanelActions>
          <button className="primary-button w-full" disabled={busy}>
            {busy ? <ChristmasLoader label="Saving wishlist…" /> : 'Save my wishlist'}
          </button>
        </PanelActions>
      </form>
    </Panel>
  )
}
