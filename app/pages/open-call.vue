<script setup lang="ts">
const route = useRoute()
const { form, restore, keep, confirmOpen, canContinue, startNew, open, refreshSaved } = useProposalForm()
const { loggedIn, user } = useUserSession()
const uploading = useUploading()
const saving = useProposalSaving()
const loadError = ref('')
// Raised when another proposal replaces the one in the form, so that the page starts again without its messages.
const version = ref(0)

const paths = ['/open-call', '/open-call/additional', '/open-call/account', '/open-call/profile', '/open-call/done']
const current = computed(() => paths.findLastIndex(path => route.path.startsWith(path)))

async function openFromLink() {
  loadError.value = ''
  const id = route.query.proposal
  if (typeof id !== 'string') return
  if (!loggedIn.value) return navigateTo('/login')
  // An unfinished upload would end up in the opened proposal, and a save must finish first.
  const isBusy = () => uploading.value > 0 || saving.value
  try {
    if (isBusy() || await canContinue(id) || isBusy() || !confirmOpen(id)) return await navigateTo('/open-call', { replace: true })
    await open(id)
    await navigateTo('/open-call', { replace: true })
    version.value++
  }
  catch {
    loadError.value = 'This proposal could not be opened. Check that you are logged in to the right account.'
  }
}

async function replaceWithNew() {
  const previous = form.value
  await startNew()
  if (form.value !== previous) version.value++
}

onMounted(() => {
  restore()
  // Without it, saving an outdated copy fails instead of undoing newer changes.
  refreshSaved().catch(() => {})
  watch(form, keep, { deep: true })
  watch(() => user.value?.id, restore)
  watch(() => route.query.proposal, openFromLink, { immediate: true })
  // It is about the link, so it ends when the person moves on.
  watch(() => [route.path, form.value.id], () => {
    loadError.value = ''
  })
})
</script>

<template>
  <div class="propose">
    <FormStepper :current="current" />
    <div class="content">
      <UiErrorText v-if="loadError" class="load-error" role="alert">
        {{ loadError }}
      </UiErrorText>
      <div v-if="form.id" class="editing">
        <p>
          You are editing “{{ form.saved?.title || 'Untitled' }}”, {{ form.state === 'submitted' ? 'which you already submitted' : 'a saved draft' }}.
        </p>
        <UiButton :disabled="uploading > 0 || saving" @click="replaceWithNew">
          Create a new proposal instead
        </UiButton>
      </div>
      <NuxtPage :page-key="page => `${page.path}:${version}`" />
    </div>
  </div>
</template>

<style scoped>
.propose {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 32px;
}
.content {
  width: 100%;
  max-width: 600px;
  margin-inline: auto;
}
.load-error {
  padding-bottom: 32px;
}
.editing {
  display: grid;
  justify-items: start;
  gap: 16px;
  padding-bottom: 32px;
  overflow-wrap: anywhere;
}
@media (min-width: 768px) {
  .propose {
    gap: 60px;
  }
}
</style>
