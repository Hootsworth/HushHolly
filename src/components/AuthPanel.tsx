'use client'

import { useActionState, useEffect } from 'react'
import { loginAction, signupAction, type ActionState } from '@/app/(frontend)/actions'
import { ArrowIcon } from '@/components/Icons'

const initialState: ActionState = { success: false, message: '' }

export default function AuthPanel() {
  const [signupState, signup, signupPending] = useActionState(signupAction, initialState)
  const [loginState, login, loginPending] = useActionState(loginAction, initialState)

  useEffect(() => {
    if (signupState.success || loginState.success) {
      window.location.assign('/')
    }
  }, [loginState.success, signupState.success])

  return (
    <div className="relative z-10 mx-auto max-w-md border-2 border-[#a92d27] bg-[#fffdf9] p-6 shadow-[8px_8px_0_#a92d27] sm:p-8">
      <div className="border-b border-[#cbbfb2] pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#a92d27]">
          New exchange
        </p>
        <h2 className="mt-2 font-display text-4xl font-normal tracking-tight text-[#241e1b]">
          Make an account
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#665e58]">
          Sign up once. Your rooms and private matches follow you to every device.
        </p>
      </div>

      <form action={signup} className="mt-6 space-y-4">
        <label className="block">
          <span className="form-label">Your name</span>
          <input
            autoComplete="name"
            className="field"
            maxLength={80}
            name="name"
            placeholder="Noel Anderson"
            required
          />
        </label>
        <label className="block">
          <span className="form-label">Email</span>
          <input
            autoComplete="email"
            className="field"
            name="email"
            placeholder="you@example.com"
            required
            type="email"
          />
        </label>
        <label className="block">
          <span className="form-label">Password</span>
          <input
            autoComplete="new-password"
            className="field"
            minLength={8}
            name="password"
            placeholder="At least 8 characters"
            required
            type="password"
          />
        </label>

        {signupState.message && (
          <p
            className={`border-l-4 px-3 py-2 text-sm ${
              signupState.success
                ? 'border-[#39734f] bg-[#eef5ef] text-[#28543a]'
                : 'border-[#a92d27] bg-[#faeeeb] text-[#85241f]'
            }`}
            role="status"
          >
            {signupState.message}
          </p>
        )}

        <button className="primary-button w-full" disabled={signupPending} type="submit">
          {signupPending ? 'Creating account...' : 'Create account and sign in'}
          <ArrowIcon className="size-4" />
        </button>
      </form>

      <div className="my-7 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#cbbfb2]" />
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7c736c]">
          Already a member
        </span>
        <span className="h-px flex-1 bg-[#cbbfb2]" />
      </div>

      <form action={login} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className="form-label">Email</span>
            <input
              autoComplete="email"
              className="field"
              name="email"
              placeholder="you@example.com"
              required
              type="email"
            />
          </label>
          <label>
            <span className="form-label">Password</span>
            <input
              autoComplete="current-password"
              className="field"
              name="password"
              placeholder="Your password"
              required
              type="password"
            />
          </label>
        </div>
        {loginState.message && (
          <p
            className={`border-l-4 px-3 py-2 text-sm ${
              loginState.success
                ? 'border-[#39734f] bg-[#eef5ef] text-[#28543a]'
                : 'border-[#a92d27] bg-[#faeeeb] text-[#85241f]'
            }`}
            role="status"
          >
            {loginState.message}
          </p>
        )}
        <button className="secondary-button w-full" disabled={loginPending} type="submit">
          {loginPending ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
