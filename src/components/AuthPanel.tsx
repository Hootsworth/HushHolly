'use client'

import { useEffect, useState, useTransition, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  forgotPasswordAction,
  googleLoginAction,
  loginAction,
  signupAction,
  verifyResetOtpAction,
} from '@/app/(frontend)/actions'
import { isFirebaseConfigured, signInWithGooglePopup } from '@/lib/firebase-client'
import { ArrowIcon } from './Icons'
import { PanelHeading } from './Panel'
import ChristmasLoader from './ChristmasLoader'
import ResetPasswordForm from './ResetPasswordForm'
import { useFormAction } from './useFormAction'

type AuthMode = 'login' | 'register' | 'forgot'

export default function AuthPanel({
  intent,
  invited,
  nextPath,
}: {
  intent: 'create' | 'join' | 'login'
  invited: boolean
  nextPath?: string
}) {
  const [mode, setMode] = useState<AuthMode>(intent === 'login' ? 'login' : 'register')
  const [email, setEmail] = useState('')

  if (mode === 'forgot') {
    return (
      <ForgotPasswordForm
        email={email}
        setEmail={setEmail}
        nextPath={nextPath}
        onBack={() => setMode('login')}
      />
    )
  }

  return (
    <AccountForm
      key={mode}
      register={mode === 'register'}
      email={email}
      setEmail={setEmail}
      invited={invited}
      nextPath={nextPath}
      switchForm={() => setMode(mode === 'register' ? 'login' : 'register')}
      onForgotPassword={() => setMode('forgot')}
      intent={intent}
    />
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.21-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.21 7.21 0 0 1 4.9 12c0-.79.14-1.57.38-2.29V6.62H1.27A12 12 0 0 0 0 12c0 1.93.46 3.76 1.27 5.38l4.01-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.09C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  )
}

function getFirebaseErrorMessage(error: unknown): string | null {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code)
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return null
    }
    if (code === 'auth/popup-blocked') {
      return 'Your browser blocked the Google sign-in window. Allow popups for this site and try again.'
    }
    if (code === 'auth/unauthorized-domain') {
      return 'Google Sign-In needs this domain authorized in Firebase Console.'
    }
  }
  return "We couldn't complete Google sign-in. Please try again."
}

function AccountForm({
  register,
  invited,
  nextPath,
  email,
  setEmail,
  switchForm,
  onForgotPassword,
  intent,
}: {
  register: boolean
  invited: boolean
  nextPath?: string
  email: string
  setEmail: (value: string) => void
  switchForm: () => void
  onForgotPassword: () => void
  intent: string
}) {
  const router = useRouter()
  const [visible, setVisible] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [googleError, setGoogleError] = useState('')
  const { state, onSubmit, busy } = useFormAction(register ? signupAction : loginAction)
  const allBusy = busy || googleBusy
  const showGoogle = isFirebaseConfigured()

  useEffect(() => {
    if (!state.success) return
    if (nextPath) router.push(nextPath)
    router.refresh()
  }, [state.success, nextPath, router])

  async function handleGoogleSignIn() {
    if (allBusy) return
    setGoogleError('')
    setGoogleBusy(true)
    try {
      const idToken = await signInWithGooglePopup()
      const result = await googleLoginAction(idToken)
      if (!result.success) {
        setGoogleError(result.message)
        setGoogleBusy(false)
        return
      }
      if (nextPath) router.push(nextPath)
      router.refresh()
    } catch (error) {
      const message = getFirebaseErrorMessage(error)
      if (message) setGoogleError(message)
      setGoogleBusy(false)
    }
  }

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
      {showGoogle && (
        <div className="mt-6">
          <button
            type="button"
            className="secondary-button w-full"
            disabled={allBusy}
            onClick={handleGoogleSignIn}
          >
            {googleBusy ? (
              <ChristmasLoader label="Signing in with Google…" />
            ) : (
              <>
                <GoogleIcon /> Continue with Google
              </>
            )}
          </button>
          {googleError && !googleBusy && (
            <p className="arrive mt-2.5 text-sm text-cherry" role="alert">
              {googleError}
            </p>
          )}
          <div className="relative my-5 flex items-center justify-center">
            <span className="h-px w-full bg-rule" aria-hidden="true" />
            <span className="bg-paper px-3 text-xs font-semibold tracking-[.12em] text-muted uppercase whitespace-nowrap">
              or continue with email
            </span>
            <span className="h-px w-full bg-rule" aria-hidden="true" />
          </div>
        </div>
      )}
      <form
        onSubmit={(event) => {
          setGoogleError('')
          onSubmit(event)
        }}
        aria-busy={allBusy}
        className={`${showGoogle ? '' : 'mt-6 '}space-y-4`}
      >
        {register && (
          <label className="block">
            <span className="form-label">Your name</span>
            <input
              autoComplete="name"
              className="field"
              disabled={allBusy}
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
            disabled={allBusy}
            maxLength={200}
            className="field"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
          />
        </label>
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label htmlFor="password" className="text-sm font-semibold text-ink">
              Password
            </label>
            {!register && (
              <button
                type="button"
                disabled={allBusy}
                onClick={onForgotPassword}
                className="text-xs font-semibold text-cherry hover:underline"
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <input
              id="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              className="field pr-16"
              disabled={allBusy}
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
              disabled={allBusy}
              className="absolute right-0 bottom-0 h-11.5 px-3 text-sm font-semibold text-cherry"
              onClick={() => setVisible(!visible)}
            >
              {visible ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
        {state.message && !busy && (
          <p className="arrive text-sm text-cherry" role="alert">
            {state.message}
          </p>
        )}
        <button className="primary-button mt-2 w-full" disabled={allBusy}>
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
          type="button"
          className="ink-link -my-2 py-2 font-bold text-cherry"
          disabled={allBusy}
          onClick={switchForm}
        >
          {register ? 'Sign in' : 'Sign up'}
        </button>
      </p>
    </div>
  )
}

function ForgotPasswordForm({
  email,
  setEmail,
  nextPath,
  onBack,
}: {
  email: string
  setEmail: (value: string) => void
  nextPath?: string
  onBack: () => void
}) {
  const [step, setStep] = useState<'email' | 'otp' | 'reset'>('email')
  const [resetToken, setResetToken] = useState('')
  const [code, setCode] = useState('')
  const [sendError, setSendError] = useState('')
  const [otpError, setOtpError] = useState('')
  const [resendNotice, setResendNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [sendPending, startSend] = useTransition()
  const [otpPending, startOtp] = useTransition()
  const [resendBusy, setResendBusy] = useState(false)

  function handleSendSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sendPending) return
    setSendError('')
    const data = new FormData(event.currentTarget)
    startSend(async () => {
      try {
        const result = await forgotPasswordAction({ success: false, message: '' }, data)
        if (!result.success) {
          setSendError(result.message)
          return
        }
        setResendNotice(null)
        setOtpError('')
        setCode('')
        setStep('otp')
      } catch {
        setSendError('Connection lost. Check your connection and try again.')
      }
    })
  }

  function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (otpPending || resendBusy) return
    setOtpError('')
    const data = new FormData(event.currentTarget)
    startOtp(async () => {
      try {
        const result = await verifyResetOtpAction({ success: false, message: '' }, data)
        if (!result.success || !result.resetToken) {
          setOtpError(result.message || "We couldn't verify that code.")
          return
        }
        setResetToken(result.resetToken)
        setStep('reset')
      } catch {
        setOtpError('Connection lost. Check your connection and try again.')
      }
    })
  }

  async function handleResend() {
    if (resendBusy || otpPending) return
    setResendBusy(true)
    setResendNotice(null)
    setOtpError('')
    try {
      const data = new FormData()
      data.set('email', email)
      const result = await forgotPasswordAction({ success: false, message: '' }, data)
      setResendNotice({
        ok: result.success,
        text: result.success ? 'We sent a fresh 6-digit code to your inbox.' : result.message,
      })
    } catch {
      setResendNotice({
        ok: false,
        text: 'Connection lost. Check your connection and try again.',
      })
    } finally {
      setResendBusy(false)
    }
  }

  if (step === 'reset' && resetToken) {
    return (
      <div className="arrive">
        <PanelHeading
          art="present"
          title={
            <>
              Choose a new <em className="text-cherry">password</em>
            </>
          }
        >
          Pick a new password with at least 8 characters.
        </PanelHeading>
        <ResetPasswordForm token={resetToken} nextPath={nextPath} />
      </div>
    )
  }

  if (step === 'otp') {
    const busy = otpPending || resendBusy
    return (
      <div className="arrive">
        <PanelHeading
          art="invite"
          title={
            <>
              Enter your <em className="text-cherry">reset code</em>
            </>
          }
        >
          Type the 6-digit code we emailed to <strong className="text-ink">{email}</strong>.
        </PanelHeading>
        <p className="mt-4 rounded-[5px] border border-[#17624e]/30 bg-[#17624e]/8 px-3.5 py-2.5 text-sm text-[#17624e]">
          If an account exists for that email, a 6-digit code is on its way. Check your inbox and
          spam folder.
        </p>
        <form onSubmit={handleOtpSubmit} aria-busy={busy} className="mt-5 space-y-4">
          <input type="hidden" name="email" value={email} />
          <label className="block">
            <span className="form-label">6-digit code</span>
            <input
              autoComplete="one-time-code"
              className="field text-center font-mono text-2xl tracking-[0.28em]"
              disabled={busy}
              inputMode="numeric"
              maxLength={10}
              name="code"
              onChange={(event) => setCode(event.target.value)}
              placeholder="123456"
              required
              value={code}
            />
          </label>
          {otpError && !busy && (
            <p className="arrive text-sm text-cherry" role="alert">
              {otpError}
            </p>
          )}
          {resendNotice && !busy && (
            <p
              className={
                resendNotice.ok
                  ? 'arrive rounded-[5px] border border-[#17624e]/30 bg-[#17624e]/8 px-3.5 py-2.5 text-sm text-[#17624e]'
                  : 'arrive text-sm text-cherry'
              }
              role={resendNotice.ok ? 'status' : 'alert'}
            >
              {resendNotice.text}
            </p>
          )}
          <button className="primary-button mt-2 w-full" disabled={busy}>
            {otpPending ? (
              <ChristmasLoader label="Verifying code…" />
            ) : (
              <>
                Verify code <ArrowIcon className="size-5" />
              </>
            )}
          </button>
        </form>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <button
            type="button"
            className="text-cherry hover:underline"
            disabled={busy}
            onClick={handleResend}
          >
            {resendBusy ? 'Sending another code…' : 'Resend code'}
          </button>
          <button
            type="button"
            className="text-muted hover:text-ink hover:underline"
            disabled={busy}
            onClick={() => {
              setCode('')
              setOtpError('')
              setResendNotice(null)
              setSendError('')
              setStep('email')
            }}
          >
            Use a different email
          </button>
        </div>
        <p className="mt-5 text-center text-sm text-muted">
          Remembered it?{' '}
          <button
            type="button"
            className="ink-link -my-2 py-2 font-bold text-cherry"
            disabled={busy}
            onClick={onBack}
          >
            Back to sign in
          </button>
        </p>
      </div>
    )
  }

  return (
    <div className="arrive">
      <PanelHeading
        art="invite"
        title={
          <>
            Reset your <em className="text-cherry">password</em>
          </>
        }
      >
        Enter your email and we&apos;ll send you a 6-digit reset code.
      </PanelHeading>
      <form onSubmit={handleSendSubmit} aria-busy={sendPending} className="mt-6 space-y-4">
        <label className="block">
          <span className="form-label">Email</span>
          <input
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={sendPending}
            maxLength={200}
            className="field"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
          />
        </label>
        {sendError && !sendPending && (
          <p className="arrive text-sm text-cherry" role="alert">
            {sendError}
          </p>
        )}
        <button className="primary-button mt-2 w-full" disabled={sendPending}>
          {sendPending ? (
            <ChristmasLoader label="Sending reset code…" />
          ) : (
            <>
              Send reset code <ArrowIcon className="size-5" />
            </>
          )}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        Remembered it?{' '}
        <button
          type="button"
          className="ink-link -my-2 py-2 font-bold text-cherry"
          disabled={sendPending}
          onClick={onBack}
        >
          Back to sign in
        </button>
      </p>
    </div>
  )
}
