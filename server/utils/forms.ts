import { createError, type RequestEvent } from 'nuxt/server'
import type { z } from 'zod'
import type { FormErrorData } from '#shared/types/forms'

const MAX_BODY_BYTES = 16 * 1024

export function formError(status: number, data: FormErrorData) {
  return createError({ status, statusText: data.message ?? 'Invalid input', data })
}

async function readLimitedText(event: RequestEvent) {
  const decoder = new TextDecoder()
  let text = ''
  let size = 0
  const reader = event.req.body?.getReader()
  while (reader) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BODY_BYTES) {
      event.res.headers.set('Connection', 'close')
      throw formError(413, { message: 'The form is too large.' })
    }
    text += decoder.decode(value, { stream: true })
  }
  return text + decoder.decode()
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  }
  catch {
    return undefined
  }
}

export async function readForm<T extends z.ZodType>(event: RequestEvent, schema: T): Promise<z.output<T>> {
  const result = schema.safeParse(parseJson(await readLimitedText(event)) ?? {})
  if (result.success) return result.data

  const fields: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? '')
    if (field) fields[field] ??= issue.message
  }
  throw formError(422, { fields })
}
