import { startTransition, useActionState, type FormEvent } from 'react'
import type { ActionState } from '@/app/(frontend)/actions'

// Keep the fields intact on validation errors. Successful forms close or navigate away.
export function useFormAction(
  action: (state: ActionState, data: FormData) => Promise<ActionState>,
) {
  const [state, dispatch, pending] = useActionState(action, { success: false, message: '' })
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || state.success) return
    const data = new FormData(event.currentTarget)
    startTransition(() => dispatch(data))
  }
  return { state, onSubmit, busy: pending || state.success }
}
