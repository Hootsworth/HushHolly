'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { mailAction } from '@/app/(frontend)/actions'
import { reactions, type Reaction, type Mail } from '@/lib/exchange'
import { LockIcon, SparkleIcon } from './Icons'
import ChristmasLoader from './ChristmasLoader'

function useMail(roomID: string) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  function send(data: FormData, done?: () => void) {
    if (busy) return
    data.set('roomID', roomID)
    setError('')
    start(async () => {
      const result = await mailAction(data).catch(() => ({
        success: false,
        message: 'Check your connection and try again.',
      }))
      if (!result.success) return setError(result.message)
      done?.()
      router.refresh()
    })
  }
  return { busy, error, send }
}

export function ReactionRow({
  roomID,
  item,
  value,
}: {
  roomID?: string
  item: string
  value?: Reaction
}) {
  const { busy, error, send } = useMail(roomID || '')
  if (!roomID)
    return value ? (
      <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-cherry">
        <SparkleIcon className="size-4" />
        Your Santa: {value}
      </p>
    ) : null
  return (
    <div className="mt-2">
      <div
        className="flex flex-wrap items-center gap-x-2 gap-y-1"
        role="group"
        aria-label="React anonymously"
      >
        {reactions.map((label) => (
          <button
            key={label}
            disabled={busy}
            aria-pressed={label === value}
            className="min-h-9 rounded-sm border border-cherry/35 px-2.5 py-1 text-[13px] font-bold text-cherry transition-colors hover:border-cherry aria-pressed:bg-cherry aria-pressed:text-paper"
            onClick={() => {
              const data = new FormData()
              data.set('kind', 'reaction')
              data.set('item', item)
              data.set('reaction', label === value ? 'clear' : label)
              send(data)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-sm text-cherry">
          {error}
        </p>
      )}
    </div>
  )
}

function Letter({ roomID, id }: { roomID: string; id?: string }) {
  const { busy, error, send } = useMail(roomID)
  return (
    <form
      className="mt-3 grid gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        send(new FormData(form), () => form.reset())
      }}
    >
      <input name="kind" type="hidden" value={id ? 'answer' : 'question'} />
      {id && <input name="id" type="hidden" value={id} />}
      <textarea
        className="field"
        aria-label={id ? 'Your answer' : 'Anonymous question'}
        rows={2}
        name="body"
        maxLength={400}
        required
        disabled={busy}
        placeholder={id ? 'Write back to your Santa…' : 'What size sweater do you wear?'}
      />
      {error && (
        <p role="alert" className="text-sm text-cherry">
          {error}
        </p>
      )}
      <button
        disabled={busy}
        className="min-h-11 justify-self-end rounded-sm bg-cherry px-4 py-2 text-sm font-semibold text-white transition hover:brightness-90"
      >
        {busy ? <ChristmasLoader label="Sending…" /> : id ? 'Send reply' : 'Ask anonymously'}
      </button>
    </form>
  )
}

export function Questions({
  asking = false,
  questions,
  roomID,
}: {
  asking?: boolean
  questions: Mail['questions']
  roomID: string
}) {
  if (!asking && !questions.length) return null
  return (
    <section
      className={`border-y border-dashed border-cherry/45 py-5 text-ink ${asking ? 'my-6' : 'mb-8'}`}
    >
      <h3 className="flex items-center gap-2 font-display text-[26px] tracking-tight">
        <LockIcon className="size-5 text-cherry" />
        {asking ? 'Ask your recipient' : 'From your Secret Santa'}
      </h3>
      <p className="mt-1 text-sm text-muted">
        {asking
          ? 'Your name stays hidden. Avoid identifying details.'
          : 'Only your Santa can see your replies.'}
      </p>
      {questions.map(({ id, question, answer }) => (
        <div key={id} className="mt-4 border-l-2 border-cherry/30 pl-4 wrap-anywhere">
          <p className="font-medium whitespace-pre-wrap">{question}</p>
          {answer ? (
            <p className="mt-1 whitespace-pre-wrap text-muted">
              <strong>{asking ? 'Reply' : 'You'}:</strong> {answer}
            </p>
          ) : asking ? (
            <p className="mt-1 text-sm text-muted italic">Waiting for a reply</p>
          ) : (
            <Letter roomID={roomID} id={id} />
          )}
        </div>
      ))}
      {asking && <Letter roomID={roomID} />}
    </section>
  )
}
