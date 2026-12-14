'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { loginAction, signupAction } from '@/app/(frontend)/actions'
import { ArrowIcon } from './Icons'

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
  const [state, submit, pending] = useActionState(register ? signupAction : loginAction, {
    success: false,
    message: '',
  })
  useEffect(() => {
    if (state.success) router.refresh()
  }, [state.success, router])

  return (
    <div className="arrive">
      <h2 id="panel-title" className="panel-title">
        {register ? 'Create an account' : 'Welcome back'}
      </h2>
      <p className="mt-2 text-muted">
        {intent === 'login'
          ? register
            ? 'Start your first gift exchange.'
            : 'Sign in to see your rooms.'
          : `${register ? 'Sign up' : 'Sign in'} to ${intent} a room.`}
      </p>
      <form action={submit} className="mt-7 space-y-5">
        {register && (
          <label className="block">
            <span className="form-label">Your name</span>
            <input
              autoComplete="name"
              className="field"
              name="name"
              minLength={2}
              maxLength={80}
              placeholder="Your name"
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
        <label className="block">
          <span className="form-label">Password</span>
          <input
            autoComplete={register ? 'new-password' : 'current-password'}
            className="field"
            name="password"
            minLength={register ? 8 : undefined}
            type="password"
            placeholder={register ? 'At least 8 characters' : 'Your password'}
            required
          />
        </label>
        {state.message && (
          <p className="arrive text-sm text-cherry" role="status">
            {state.message}
          </p>
        )}
        <button className="primary-button w-full" disabled={pending || state.success}>
          {pending || state.success ? 'Just a moment…' : register ? 'Create account' : 'Sign in'}{' '}
          <ArrowIcon className="size-5" />
        </button>
      </form>
      <p className="mt-6 text-center text-sm">
        {register ? 'Already have an account?' : 'New to Mistle?'}{' '}
        <button className="ink-link font-bold text-cherry" disabled={pending} onClick={switchForm}>
          {register ? 'Sign in' : 'Sign up'}
        </button>
      </p>
    </div>
  )
}
