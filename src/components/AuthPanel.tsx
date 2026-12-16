'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { loginAction, signupAction } from '@/app/(frontend)/actions'
import { ArrowIcon } from './Icons'
import { PanelHeading } from './Panel'
import ChristmasLoader from './ChristmasLoader'
import { useFormAction } from './useFormAction'

export default function AuthPanel({
  intent,
  invited,
  nextPath,
}: {
  intent: 'create' | 'join' | 'login'
  invited: boolean
  nextPath?: string
}) {
  const [register, setRegister] = useState(intent !== 'login')
  const [email, setEmail] = useState('')
  return (
    <AccountForm
      key={String(register)}
      register={register}
      email={email}
      setEmail={setEmail}
      invited={invited}
      nextPath={nextPath}
      switchForm={() => setRegister(!register)}
      intent={intent}
    />
  )
}

function AccountForm({
  register,
  invited,
  nextPath,
  email,
  setEmail,
  switchForm,
  intent,
}: {
  register: boolean
  invited: boolean
  nextPath?: string
  email: string
  setEmail: (value: string) => void
  switchForm: () => void
  intent: string
}) {
  const router = useRouter()
  const [visible, setVisible] = useState(false)
  const { state, onSubmit, busy } = useFormAction(register ? signupAction : loginAction)
  useEffect(() => {
    if (!state.success) return
    if (nextPath) router.push(nextPath)
    router.refresh()
  }, [state.success, nextPath, router])

  return (
    <div className="arrive">
      <PanelHeading
        art={intent === 'join' ? 'invite' : 'present'}
        title={
          register ? (
            <>
              Create an <em className="text-cherry">account</em>
            </>
          ) : nextPath ? (
            <>
              Open your <em className="text-cherry">match</em>
            </>
          ) : (
            <>
              Welcome <em className="text-cherry">back</em>
            </>
          )
        }
      >
        {invited
          ? `Your invite code is ready. ${register ? 'Sign up' : 'Sign in'} to join the room.`
          : nextPath && !register
            ? 'Sign in to unwrap your Secret Santa match and see their wishlist.'
            : intent === 'login'
              ? register
                ? 'Start your first gift exchange.'
                : 'Sign in to see your Secret Santa rooms.'
              : `${register ? 'Sign up' : 'Sign in'} to ${intent === 'create' ? 'host your gift exchange' : 'enter your invite code'}.`}
      </PanelHeading>
      <form onSubmit={onSubmit} aria-busy={busy} className="mt-6 space-y-4">
        {register && (
          <label className="block">
            <span className="form-label">Your name</span>
            <input
              autoComplete="name"
              className="field"
              name="name"
              minLength={2}
              maxLength={80}
              placeholder="What should we call you?"
              required
            />
          </label>
        )}
        <label className="block">
          <span className="form-label">Email</span>
          <input
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={200}
            className="field"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
          />
        </label>
        <div className="relative">
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <input
            id="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            className="field pr-16"
            name="password"
            minLength={register ? 8 : undefined}
            maxLength={200}
            type={visible ? 'text' : 'password'}
            placeholder={register ? 'At least 8 characters' : 'Your password'}
            required
          />
          <button
            type="button"
            aria-controls="password"
            aria-pressed={visible}
            className="absolute right-0 bottom-0 h-11.5 px-3 text-sm font-semibold text-cherry"
            onClick={() => setVisible(!visible)}
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        </div>
        {state.message && !busy && (
          <p className="arrive text-sm text-cherry" role="alert">
            {state.message}
          </p>
        )}
        <button className="primary-button mt-2 w-full" disabled={busy}>
          {busy ? (
            <ChristmasLoader label={register ? 'Creating account…' : 'Signing in…'} />
          ) : (
            <>
              {register ? 'Create account' : 'Sign in'} <ArrowIcon className="size-5" />
            </>
          )}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        {register ? 'Already have an account?' : 'New to Hush Holly?'}{' '}
        <button
          className="ink-link -my-2 py-2 font-bold text-cherry"
          disabled={busy}
          onClick={switchForm}
        >
          {register ? 'Sign in' : 'Sign up'}
        </button>
      </p>
    </div>
  )
}
