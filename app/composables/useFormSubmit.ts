// Forms that must not run at the same time share a lock.
export function useFormSubmit(action: () => Promise<unknown>, lock = ref(false)) {
  const { fetch: refreshSession } = useUserSession()
  const router = useRouter()
  const pending = ref(false)
  const message = ref('')
  const fields = ref<Record<string, string>>({})

  async function submit() {
    if (lock.value) return
    lock.value = true
    pending.value = true
    message.value = ''
    fields.value = {}
    try {
      await action()
    }
    catch (error) {
      ({ fields: fields.value, message: message.value } = readFormError(error))
      // Lets the Account step of the proposal form open. Other forms log in again in a new tab.
      if (isSessionEnded(error) && router.currentRoute.value.path.startsWith('/open-call')) await refreshSession()
      await nextTick()
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
    finally {
      pending.value = false
      lock.value = false
    }
  }

  return { pending, message, fields, submit }
}
