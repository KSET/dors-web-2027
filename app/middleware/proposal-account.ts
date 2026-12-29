export default defineNuxtRouteMiddleware(async () => {
  if (!await checkLoggedIn()) return navigateTo('/open-call/account')
})
