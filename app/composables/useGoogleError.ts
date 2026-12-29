const errors: Record<string, string> = {
  'email-taken': 'An account with your Google email address already exists. Log in with email instead.',
  'google': 'Google login did not work. Try again, or log in with email.',
}

export function useGoogleError() {
  const route = useRoute()
  return computed(() => errors[String(route.query.error)])
}
