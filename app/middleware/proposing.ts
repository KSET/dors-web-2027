// For the Account step: logged-in people skip it, and everyone else returns to the form after logging in.
export default defineNuxtRouteMiddleware(async () => {
  const proposing = useProposing()
  if (await checkLoggedIn()) return navigateTo('/open-call/profile')
  proposing.value = true
})
