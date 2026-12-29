<script setup lang="ts">
const props = defineProps<{
  name: string
  label: string
  kind: UploadKind
  optional?: boolean
  optionalLabel?: string
  error?: string
}>()
const model = defineModel<Attachment | null>({ required: true })

const { loggedIn, fetch: refreshSession } = useUserSession()
const route = useRoute()
const uploading = useUploading()
const progress = ref<number>()
const dragging = ref(false)
const failure = ref('')

// Leaving the page would lose the file.
onBeforeRouteLeave(() => {
  if (progress.value === undefined) return
  failure.value = 'Wait until this file is uploaded.'
  return false
})

const isImage = computed(() => props.kind !== 'review-material')
const errorText = computed(() => failure.value || props.error)

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

async function keepFile(file: File) {
  await storeFile(props.name, file)
  model.value = { id: null, name: file.name, size: file.size }
}

async function choose(file: File | undefined) {
  if (!file || progress.value !== undefined) return
  failure.value = ''
  if (!file.size) failure.value = 'This file is empty.'
  else if (file.size > MAX_UPLOAD_BYTES) failure.value = `This file is larger than ${MAX_UPLOAD_MB} MB.`
  else if (isImage.value && !['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type)) failure.value = 'Choose a PNG, JPEG, GIF or WebP image.'
  if (failure.value) return

  progress.value = 0
  uploading.value++
  try {
    // Only logged-in people can edit a profile, and its picture is never kept in the browser.
    if (loggedIn.value || props.kind === 'profile-picture') {
      try {
        model.value = await uploadFile(props.kind, file, (percent) => {
          progress.value = percent
        })
      }
      catch (error) {
        // Also lets the Account step of the proposal form open.
        if (isSessionEnded(error) && route.path.startsWith('/open-call')) await refreshSession()
        if (loggedIn.value || props.kind === 'profile-picture') throw error
        await keepFile(file)
      }
    }
    else {
      await keepFile(file)
    }
    failure.value = ''
  }
  catch (error) {
    failure.value = loggedIn.value || props.kind === 'profile-picture'
      ? readFormError(error).message
      : 'Your browser could not keep this file. Log in first, then add it.'
  }
  finally {
    progress.value = undefined
    uploading.value--
  }
}

function pick(event: Event) {
  const input = event.target as HTMLInputElement
  choose(input.files?.[0])
  // Lets the same file be chosen again.
  input.value = ''
}

function drop(event: DragEvent) {
  dragging.value = false
  choose(event.dataTransfer?.files[0])
}
</script>

<template>
  <UiField :name="name" :label="label" :optional="optional" :optional-label="optionalLabel" :error="errorText">
    <template #default="{ describedBy }">
      <label
        class="control drop"
        :class="{ dragging }"
        @dragover.prevent="dragging = true"
        @dragleave="dragging = false"
        @drop.prevent="drop"
      >
        <input
          :id="name"
          class="visually-hidden"
          type="file"
          :accept="isImage ? 'image/png,image/jpeg,image/gif,image/webp' : undefined"
          :aria-invalid="errorText ? true : undefined"
          :aria-describedby="describedBy"
          @change="pick"
        >
        <UiIcon name="file" />
        <span v-if="progress !== undefined" role="status">Uploading… {{ progress }} %</span>
        <span v-else-if="model" class="file">{{ model.name }} ({{ formatSize(model.size) }})</span>
        <template v-else>
          <span class="wide">Drag and drop or click to choose a file.</span>
          <span class="narrow">Upload a file.</span>
        </template>
      </label>
      <div v-if="model && progress === undefined">
        <UiButton @click="model = null">
          Remove file
        </UiButton>
      </div>
    </template>
    <template v-if="$slots.note" #note>
      <slot name="note" />
    </template>
    <template #error>
      <LoginAgainLink v-if="failure === SESSION_ENDED" />
    </template>
  </UiField>
</template>

<style scoped>
.drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  /* Contains the hidden input, so focusing it does not scroll the page. */
  position: relative;
  height: auto;
  min-height: 114px;
  padding: 24px;
  text-align: center;
  cursor: pointer;
}
.drop:active,
.dragging {
  --glow: var(--glow-highlight);
  border-color: var(--stroke-highlight);
}
.drop:has(:focus-visible) {
  outline: 2px solid var(--white);
  outline-offset: 3px;
}
.drop:has([aria-invalid='true']) {
  border-color: var(--error);
}
.file {
  max-width: 100%;
  overflow-wrap: anywhere;
}
.wide {
  display: none;
}
@media (min-width: 768px) {
  .drop {
    min-height: 182px;
  }
  .wide {
    display: inline;
  }
  .narrow {
    display: none;
  }
}
</style>
