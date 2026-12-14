import { startTransition, useActionState, type FormEvent } from 'react'
import type { ActionState } from '@/app/(frontend)/actions'

// Keep the fields intact on validation errors. Successful forms close or navigate away.
export function useFormAction(
  action: (state: ActionState, data: FormData) => Promise<ActionState>,
) {
  const [state, dispatch, pending] = useActionState(
    async (previous: ActionState, data: FormData) => {
      try {
        return await action(previous, data)
      } catch {
        return { success: false, message: 'Connection lost. Check your connection and try again.' }
      }
    },
    { success: false, message: '' } as ActionState,
  )
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || state.success) return
    const data = new FormData(event.currentTarget)
    startTransition(() => dispatch(data))
  }
  return { state, onSubmit, busy: pending || state.success }
}
