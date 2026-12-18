'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { resetPasswordAction } from '@/app/(frontend)/actions'
import ChristmasLoader from './ChristmasLoader'
import { ArrowIcon } from './Icons'
import { useFormAction } from './useFormAction'

export default function ResetPasswordForm({
  token,
  nextPath,
}: {
  token: string
  nextPath?: string
}) {
  const router = useRouter()
  const [visible, setVisible] = useState(false)
  const { state, onSubmit, busy } = useFormAction(resetPasswordAction)
  const destination = nextPath || '/'

  useEffect(() => {
    if (!state.success) return
    router.push(destination)
    router.refresh()
  }, [state.success, destination, router])

  return (
    <form onSubmit={onSubmit} aria-busy={busy} className="mt-6 space-y-4">
      <input type="hidden" name="token" value={token} />
      <div className="relative">
        <label htmlFor="new-password" className="form-label">
          New password
        </label>
        <input
          id="new-password"
          autoComplete="new-password"
          className="field pr-16"
          disabled={busy}
          name="password"
          minLength={8}
          maxLength={200}
          type={visible ? 'text' : 'password'}
          placeholder="At least 8 characters"
          required
        />
        <button
          type="button"
          aria-controls="new-password"
          aria-pressed={visible}
          disabled={busy}
          className="absolute right-0 bottom-0 h-11.5 px-3 text-sm font-semibold text-cherry"
          onClick={() => setVisible(!visible)}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      <label className="block">
        <span className="form-label">Confirm new password</span>
        <input
          autoComplete="new-password"
          className="field"
          disabled={busy}
          name="confirmPassword"
          minLength={8}
          maxLength={200}
          type={visible ? 'text' : 'password'}
          placeholder="Type your new password again"
          required
        />
      </label>
      {state.message && (
        <p
          className={
            state.success
              ? 'arrive rounded-[5px] border border-[#17624e]/30 bg-[#17624e]/8 px-3.5 py-2.5 text-sm text-[#17624e]'
              : 'arrive text-sm text-cherry'
          }
          role={state.success ? 'status' : 'alert'}
        >
          {state.message}
        </p>
      )}
      <button className="primary-button mt-2 w-full" disabled={busy}>
        {busy ? (
          <ChristmasLoader label="Updating password…" />
        ) : (
          <>
            Update password <ArrowIcon className="size-5" />
          </>
        )}
      </button>
      {state.success && (
        <p className="text-center text-sm text-muted">
          <Link href={destination} className="ink-link font-semibold text-cherry">
            Go to your rooms
          </Link>
        </p>
      )}
    </form>
  )
}
