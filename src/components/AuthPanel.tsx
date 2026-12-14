'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { loginAction, signupAction, type ActionState } from '@/app/(frontend)/actions'
import { ArrowIcon, GiftIcon } from '@/components/Icons'

const initialState: ActionState = { success: false, message: '' }

export default function AuthPanel() {
  const router = useRouter()
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [signupState, signup, signupPending] = useActionState(signupAction, initialState)
  const [loginState, login, loginPending] = useActionState(loginAction, initialState)
  const state = mode === 'signup' ? signupState : loginState

  useEffect(() => {
    if (state.success) router.refresh()
  }, [router, state.success])

  return (
    <div className="relative z-10 mx-auto max-w-md rounded-[2rem] border border-white/90 bg-white/90 p-3 shadow-[0_30px_80px_rgba(63,51,35,0.16)] backdrop-blur">
      <div className="rounded-[1.45rem] border border-[#eadfce] p-6 sm:p-8">
        <div className="mb-7 flex rounded-full bg-[#f3ede4] p-1">
          {(['signup', 'login'] as const).map((item) => (
            <button
              className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                mode === item
                  ? 'bg-[#18392f] text-white shadow-sm'
                  : 'text-[#6d776f] hover:text-[#18392f]'
              }`}
              key={item}
              onClick={() => setMode(item)}
              type="button"
            >
              {item === 'signup' ? 'Create account' : 'Sign in'}
            </button>
          ))}
        </div>

        <div className="mb-6 flex items-start justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c74332]">
              {mode === 'signup' ? 'Start a tradition' : 'Welcome back'}
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#18392f]">
              {mode === 'signup' ? 'Your exchange awaits' : 'See your rooms'}
            </h2>
          </div>
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#f4dfd6] text-[#c74332]">
            <GiftIcon className="size-5" />
          </span>
        </div>

        <form action={mode === 'signup' ? signup : login} className="space-y-4">
          {mode === 'signup' && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-[#294c41]">Your name</span>
              <input
                autoComplete="name"
                className="field"
                maxLength={80}
                name="name"
                placeholder="Noel Anderson"
                required
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold text-[#294c41]">Email</span>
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
            <span className="mb-1.5 block text-sm font-bold text-[#294c41]">Password</span>
            <input
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className="field"
              minLength={8}
              name="password"
              placeholder="At least 8 characters"
              required
              type="password"
            />
          </label>

          {state.message && (
            <p
              className={`rounded-xl px-3 py-2.5 text-sm ${
                state.success ? 'bg-[#e4f0e9] text-[#1e5b42]' : 'bg-[#fae9e4] text-[#9a3d30]'
              }`}
              role="status"
            >
              {state.message}
            </p>
          )}

          <button
            className="primary-button w-full"
            disabled={signupPending || loginPending}
            type="submit"
          >
            {signupPending || loginPending
              ? 'Just a moment...'
              : mode === 'signup'
                ? 'Create my account'
                : 'Sign in'}
            <ArrowIcon className="size-4" />
          </button>
        </form>
        <p className="mt-5 text-center text-xs leading-5 text-[#849087]">
          Your rooms and matches stay private to signed-in members.
        </p>
      </div>
    </div>
  )
}
