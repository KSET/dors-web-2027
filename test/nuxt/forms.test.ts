import { FetchError } from 'ofetch'
import { describe, expect, it, vi } from 'vitest'
import { failure, fakeApi } from './helpers'

const errorOf = (action: () => Promise<unknown>) => action().then(() => undefined, (error: unknown) => error)

async function errorFrom(answer: Response) {
  fakeApi({ 'POST /api/test': () => answer })
  const error = await errorOf(() => $fetch<unknown>('/api/test', { method: 'POST' }))
  expect(error).toBeInstanceOf(FetchError)
  return error
}

describe('isSessionEnded', () => {
  it('tells an ended session from a wrong password', async () => {
    expect(isSessionEnded(await errorFrom(failure(401)))).toBe(true)
    expect(isSessionEnded(await errorFrom(failure(401, { message: 'Wrong email or password.' })))).toBe(false)
    expect(isSessionEnded(await errorFrom(failure(401, { fields: { password: 'Wrong.' } })))).toBe(false)
    expect(isSessionEnded(await errorFrom(failure(403)))).toBe(false)
  })
})

describe('readFormError', () => {
  it('returns the message and fields of the server', async () => {
    expect(readFormError(await errorFrom(failure(409, { message: 'Taken.' })))).toEqual({ message: 'Taken.', fields: {} })
    expect(readFormError(await errorFrom(failure(422, { fields: { title: 'Enter a title.' } })))).toEqual({ message: '', fields: { title: 'Enter a title.' } })
  })

  it('explains an ended session', async () => {
    expect(readFormError(await errorFrom(failure(401)))).toEqual({ message: SESSION_ENDED, fields: {} })
  })

  it('has a message for errors without one, and hides their details', async () => {
    const message = 'Something went wrong. Try again in a few minutes.'
    expect(readFormError(await errorFrom(failure(500)))).toEqual({ message, fields: {} })
    expect(readFormError(new TypeError('x is undefined'))).toEqual({ message, fields: {} })
  })
})

describe('useFormSubmit', () => {
  it('is pending while the action runs, and ignores a second click', async () => {
    let finish = () => {}
    const action = vi.fn(() => new Promise<void>(done => finish = done))
    const { pending, submit } = useFormSubmit(action)
    const submitted = submit()
    await submit()
    expect(pending.value).toBe(true)
    expect(action).toHaveBeenCalledTimes(1)
    finish()
    await submitted
    expect(pending.value).toBe(false)
  })

  it('does not run together with a form that shares its lock', async () => {
    let finish = () => {}
    const lock = ref(false)
    const other = vi.fn(async () => {})
    const first = useFormSubmit(() => new Promise<void>(done => finish = done), lock)
    const second = useFormSubmit(other, lock)
    const submitted = first.submit()
    await second.submit()
    expect(other).not.toHaveBeenCalled()
    expect(second.pending.value).toBe(false)
    finish()
    await submitted
    await second.submit()
    expect(other).toHaveBeenCalledTimes(1)
  })

  it('shows the errors, and clears them on the next try', async () => {
    const action = vi.fn(async () => {})
    action.mockRejectedValueOnce(formFailure({ message: 'No.', fields: { title: 'Enter a title.' } }))
    const { pending, message, fields, submit } = useFormSubmit(action)
    await submit()
    expect([pending.value, message.value, fields.value]).toEqual([false, 'No.', { title: 'Enter a title.' }])
    await submit()
    expect([message.value, fields.value]).toEqual(['', {}])
  })

  it('moves the focus to the first invalid field', async () => {
    const input = document.createElement('input')
    input.setAttribute('aria-invalid', 'true')
    document.body.append(input)
    await useFormSubmit(() => Promise.reject(formFailure({ fields: { title: 'Enter a title.' } }))).submit()
    expect(document.activeElement).toBe(input)
    input.remove()
  })
})
