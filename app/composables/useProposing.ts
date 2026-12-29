// Set while someone logs in to finish a proposal, so that every way of logging in leads back to it.
// It lasts as long as the link in the confirmation email. The server reads it after a Google login.
export const useProposing = () => useCookie<boolean | null>(PROPOSING_COOKIE, {
  maxAge: 60 * 60 * 24,
  sameSite: 'lax',
  secure: !import.meta.dev,
})
