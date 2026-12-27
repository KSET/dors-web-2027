import type { NuxtError } from '#app'

// Admin access can end at any time, so pass the error of every admin request through here:
// 401 leads to login and 403 to the error page. The page handles all other errors itself.
export function useAdminAccess(error: Ref<NuxtError<unknown> | undefined>) {
  const nuxtApp = useNuxtApp()
  const { clear } = useUserSession()

  async function check() {
    if (error.value?.status === 403) {
      nuxtApp.runWithContext(() => showError({ status: 403, statusText: 'Forbidden' }))
    }
    if (error.value?.status !== 401) return
    try {
      // End the stale session, or /login would redirect to /account.
      await clear()
      await nuxtApp.runWithContext(() => navigateTo('/login'))
    }
    catch {
      // The page still shows its error and a retry.
    }
  }

  watch(error, check)
  return check()
}
