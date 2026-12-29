import type { z } from 'zod'
import type { FormErrorData } from '#shared/types/forms'

// Has the same shape as an error of $fetch.
export function formFailure(data: FormErrorData, status?: number) {
  return Object.assign(new Error(data.message ?? 'Invalid input'), { status, data: { data } })
}

export const SESSION_ENDED = 'You are no longer logged in, so this was not saved.'

// A wrong password also has the status 401, but it comes with a message.
export function isSessionEnded(error: unknown) {
  const { status, data } = error as { status?: number, data?: { data?: FormErrorData } }
  return status === 401 && !data?.data?.message && !data?.data?.fields
}

export function readFormError(error: unknown) {
  if (isSessionEnded(error)) return { fields: {}, message: SESSION_ENDED }
  const data = (error as { data?: { data?: FormErrorData } }).data?.data
  return {
    fields: data?.fields ?? {},
    message: data?.message ?? (data?.fields ? '' : 'Something went wrong. Try again in a few minutes.'),
  }
}

export function validate(schema: z.ZodType, values: unknown) {
  const result = schema.safeParse(values)
  if (!result.success) throw formFailure({ fields: fieldErrors(result.error) })
}
