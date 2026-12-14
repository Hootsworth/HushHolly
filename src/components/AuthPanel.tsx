'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { loginAction, signupAction } from '@/app/(frontend)/actions'
import { ArrowIcon } from './Icons'
import { PanelHeading } from './Panel'
import ChristmasLoader from './ChristmasLoader'
import { useFormAction } from './useFormAction'

export default function AuthPanel({ intent }: { intent: 'create' | 'join' | 'login' }) {
  const [register, setRegister] = useState(intent !== 'login')
  return (
    <AccountForm
      key={String(register)}
      register={register}
      switchForm={() => setRegister(!register)}
      intent={intent}
    />
  )
}

function AccountForm({
  register,
  switchForm,
  intent,
}: {
  register: boolean
  switchForm: () => void
  intent: string
}) {
  const router = useRouter()
  const [visible, setVisible] = useState(false)
  const { state, onSubmit, busy } = useFormAction(register ? signupAction : loginAction)
  useEffect(() => {
    if (state.success) router.refresh()
  }, [state.success, router])

  return (
    <div className="arrive">
      <PanelHeading
        art={intent === 'join' ? 'invite' : 'present'}
        title={
          register ? (
            <>
              Create an <em className="text-cherry">account</em>
            </>
          ) : (
            <>
              Welcome <em className="text-cherry">back</em>
            </>
          )
        }
      >
        {intent === 'login'
          ? register
            ? 'Start your first gift exchange.'
            : 'Sign in to see your Secret Santa rooms.'
          : `${register ? 'Sign up' : 'Sign in'} to ${intent === 'create' ? 'host your gift exchange' : 'enter your invite code'}.`}
      </PanelHeading>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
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
        <button className="ink-link font-bold text-cherry" disabled={busy} onClick={switchForm}>
          {register ? 'Sign in' : 'Sign up'}
        </button>
      </p>
    </div>
  )
}
