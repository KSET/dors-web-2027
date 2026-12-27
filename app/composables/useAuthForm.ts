import type { FormErrorData } from '#shared/types/forms'

type AuthUrl = `/api/auth/${'login' | 'register' | 'confirm' | 'forgot-password' | 'reset-password'}`

export function useAuthForm(url: AuthUrl, body: Record<string, string>, onSuccess?: () => void) {
  const pending = ref(false)
  const message = ref('')
  const fields = ref<Record<string, string>>({})
  const { fetch: refreshSession, loggedIn, error: sessionError } = useUserSession()

  async function openAccount() {
    await refreshSession()
    // Login worked but the session refresh failed: let a full page load check the cookie.
    const external = !loggedIn.value || Boolean(sessionError.value)
    await navigateTo('/account', { external })
  }

  async function submit() {
    if (pending.value) return
    pending.value = true
    message.value = ''
    fields.value = {}
    try {
      await $fetch<unknown>(url, { method: 'POST', body })
      await (onSuccess ?? openAccount)()
    }
    catch (error) {
      const data = (error as { data?: { data?: FormErrorData } }).data?.data
      fields.value = data?.fields ?? {}
      message.value = data?.message
        ?? (data?.fields ? '' : 'Something went wrong. Try again in a few minutes.')
      await nextTick()
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
    finally {
      pending.value = false
    }
  }

  return { pending, message, fields, submit }
}
