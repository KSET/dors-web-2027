export default defineNuxtRouteMiddleware(async () => {
  const { loggedIn, error, fetch } = useUserSession()
  if (import.meta.client && error.value) await fetch()
  if (error.value) throw createError({ status: 503, statusText: 'Service Unavailable', fatal: true })
  if (!loggedIn.value) return navigateTo('/login')
})
