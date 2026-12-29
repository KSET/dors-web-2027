export default defineNuxtRouteMiddleware(async () => {
  if (!await checkLoggedIn()) return navigateTo('/login')
})
