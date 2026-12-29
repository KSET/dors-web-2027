// Fails when the session could not be checked, because the person may still be logged in.
export async function checkLoggedIn() {
  const { loggedIn, error, fetch } = useUserSession()
  if (import.meta.client && error.value) await fetch()
  if (error.value) throw createError({ status: 503, statusText: 'Service Unavailable', fatal: true })
  return loggedIn.value
}
