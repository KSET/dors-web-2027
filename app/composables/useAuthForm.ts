type AuthUrl = `/api/auth/${'login' | 'register' | 'confirm' | 'forgot-password' | 'reset-password'}`

export function useAuthForm(url: AuthUrl, body: Record<string, string>, onSuccess?: () => void) {
  const { fetch: refreshSession, loggedIn, error: sessionError } = useUserSession()
  const proposing = useProposing()

  async function openAccount() {
    await refreshSession()
    // Login worked but the session refresh failed: let a full page load check the cookie.
    const external = !loggedIn.value || Boolean(sessionError.value)
    await navigateTo(proposing.value ? '/open-call/profile' : '/account', { external })
  }

  return useFormSubmit(async () => {
    await $fetch<unknown>(url, { method: 'POST', body })
    await (onSuccess ?? openAccount)()
  })
}
