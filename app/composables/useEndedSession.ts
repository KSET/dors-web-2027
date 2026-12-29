import type { NuxtError } from '#app'

// Leads to login when a request of the page finds that the session ended. The page handles all other errors itself.
export function useEndedSession(error: Ref<NuxtError<unknown> | undefined>, loginPath: string) {
  const nuxtApp = useNuxtApp()
  const { fetch: refreshSession, loggedIn } = useUserSession()

  async function check() {
    if (error.value?.status !== 401) return
    // Until this is refreshed, the login page would redirect back here.
    await refreshSession()
    if (!loggedIn.value) await nuxtApp.runWithContext(() => navigateTo(loginPath))
  }

  watch(error, check)
  return check()
}
