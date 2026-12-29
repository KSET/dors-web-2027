export function useDraftButton(saveProfile?: () => Promise<unknown>) {
  const { form, keep, save } = useProposalForm()
  const { loggedIn } = useUserSession()
  const uploading = useUploading()
  const status = ref('')

  const label = computed(() => form.value.state === 'submitted' ? 'Save changes' : 'Save as Draft')

  const { pending, message, fields, submit } = useFormSubmit(async () => {
    status.value = ''
    requireUploadsDone(uploading)
    if (!loggedIn.value) {
      if (!keep()) throw formFailure({ message: 'Your browser does not allow saving the draft. Log in to save it.' })
      status.value = 'Draft saved in this browser. Log in at the Account step to save it to your account.'
      return
    }
    await saveProfile?.()
    const { state, invitationFailed } = await save(false)
    status.value = state === 'submitted' ? 'Changes saved.' : 'Draft saved to your account.'
    if (invitationFailed) status.value += ' We could not invite your additional speaker. Save again later to send the invitation.'
  }, useProposalSaving())

  return { label, status, pending, message, fields, submit }
}
