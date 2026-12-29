import type { ProfileForm } from '~/components/ProfileFields.vue'

export async function useProfile() {
  const uploading = useUploading()
  const { data, error, refresh } = await useFetch('/api/profile', { key: 'profile' })
  const saved = ref<ProfileForm>({ name: '', biography: '', picture: null, useGravatar: false, availability: [] })
  const profile = ref<ProfileForm>({ ...saved.value })

  const edits = computed(() => Object.fromEntries(
    Object.entries(profile.value).filter(([field, value]) => JSON.stringify(value) !== JSON.stringify(saved.value[field as keyof ProfileForm])),
  ) as Partial<ProfileForm>)

  watch(data, (value) => {
    if (!value) return
    const { name, biography, picture, useGravatar, availability } = value
    const kept = edits.value
    saved.value = { name, biography, picture, useGravatar, availability: [...availability] }
    profile.value = { ...saved.value, ...kept }
  }, { immediate: true })

  async function saveProfile() {
    requireUploadsDone(uploading)
    const sent = { ...profile.value }
    const { picture, ...fields } = sent
    await $fetch('/api/profile', { method: 'PATCH', body: { ...fields, pictureId: picture?.id ?? null } })
    saved.value = sent
  }

  return { data, error, refresh, profile, edits, saveProfile }
}
