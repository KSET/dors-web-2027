import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LoginForm, RegisterForm } from '#components'
import { apiCalls, failure, fakeApi, logIn } from './helpers'

const { navigateTo } = vi.hoisted(() => ({ navigateTo: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateTo)

async function fill(form: VueWrapper, values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) await form.get(`#${name}`).setValue(value)
}

async function submit(form: VueWrapper, done: () => void) {
  await form.get('form').trigger('submit')
  await vi.waitFor(async () => {
    await flushPromises()
    done()
  })
}

beforeEach(() => {
  navigateTo.mockReset()
  useProposing().value = null
})

describe('LoginForm', () => {
  const values = { email: 'ana@example.com', password: 'correct horse' }

  it('logs in and opens the account', async () => {
    fakeApi({ 'POST /api/auth/login': () => {
      logIn()
      return { ok: true }
    } })
    const form = await mountSuspended(LoginForm)
    await fill(form, values)
    await submit(form, () => expect(navigateTo).toHaveBeenCalledWith('/account', { external: false }))
    expect(apiCalls()).toEqual([{ method: 'POST', path: '/api/auth/login', body: values }])
  })

  it('goes back to the proposal of someone who was writing one', async () => {
    useProposing().value = true
    fakeApi({ 'POST /api/auth/login': () => {
      logIn()
      return { ok: true }
    } })
    const form = await mountSuspended(LoginForm)
    await submit(form, () => expect(navigateTo).toHaveBeenCalledWith('/open-call/profile', { external: false }))
  })

  it('announces a wrong password and stays open', async () => {
    fakeApi({ 'POST /api/auth/login': () => failure(401, { message: 'Wrong email or password.' }) })
    const form = await mountSuspended(LoginForm)
    await fill(form, values)
    await submit(form, () => expect(form.get('[role="alert"]').text()).toBe('Wrong email or password.'))
    expect(navigateTo).not.toHaveBeenCalled()
    expect(form.get<HTMLInputElement>('#email').element.value).toBe(values.email)
  })

  it('shows an error at its field', async () => {
    fakeApi({ 'POST /api/auth/login': () => failure(422, { fields: { email: 'Enter a valid email address.' } }) })
    const form = await mountSuspended(LoginForm)
    await submit(form, () => expect(form.get('#email').attributes('aria-invalid')).toBe('true'))
    expect(form.get(`#${form.get('#email').attributes('aria-describedby')}`).text()).toBe('Enter a valid email address.')
    expect(form.get('#password').attributes('aria-invalid')).toBeUndefined()
  })
})

describe('RegisterForm', () => {
  const values = { name: 'Ana Anić', email: 'ana@example.com', password: 'correct horse', passwordRepeat: 'correct horse' }

  it('asks to check the inbox, and keeps the details for another try', async () => {
    fakeApi({ 'POST /api/auth/register': () => ({ ok: true }) })
    const form = await mountSuspended(RegisterForm)
    await fill(form, values)
    await submit(form, () => expect(form.text()).toContain('Check your inbox'))
    expect(apiCalls()[0]!.body).toEqual(values)
    expect(form.get('[role="status"]').text()).toContain('ana@example.com')
    expect(navigateTo).not.toHaveBeenCalled()

    await form.get('button').trigger('click')
    expect(form.get<HTMLInputElement>('#name').element.value).toBe('Ana Anić')
  })

  it('shows every invalid field', async () => {
    fakeApi({ 'POST /api/auth/register': () => failure(422, { fields: { name: 'Enter your full name.', passwordRepeat: 'The passwords do not match.' } }) })
    const form = await mountSuspended(RegisterForm)
    await submit(form, () => expect(form.text()).toContain('Enter your full name.'))
    expect(form.text()).toContain('The passwords do not match.')
    expect(form.text()).not.toContain('Check your inbox')
  })
})
