// For the general login pages: someone who left the proposal form must not end up in it after logging in here.
export default defineNuxtRouteMiddleware(() => {
  useProposing().value = null
})
