<script setup lang="ts">
const props = defineProps<{
  name: string
  label: string
  placeholder: string
  maxlength: number
  optional?: boolean
  error?: string
}>()
const model = defineModel<string>({ required: true })

const preview = ref(false)
const html = ref('')
const tabs = useTemplateRef<{ $el: HTMLElement }[]>('tabs')

async function render() {
  const text = model.value
  const rendered = await renderMarkdown(text)
  // Changed in the meantime.
  if (text !== model.value) return render()
  html.value = rendered
}

// The text can also change from outside, when another proposal is opened.
watch(model, () => {
  if (preview.value) void render()
})

async function show(value: boolean) {
  if (value) await render()
  preview.value = value
}

async function switchTab() {
  await show(!preview.value)
  await nextTick()
  tabs.value?.find(({ $el }) => $el.getAttribute('aria-selected') === 'true')?.$el.focus()
}

// An error can only be fixed in the text.
watch(() => props.error, (error) => {
  if (error) preview.value = false
}, { flush: 'sync' })
</script>

<template>
  <UiField :name="name" :label="label" :optional="optional" :error="error">
    <template #default="{ describedBy }">
      <div>
        <div class="tabs" role="tablist" :aria-labelledby="`${name}-label`" @keydown.left.prevent="switchTab" @keydown.right.prevent="switchTab">
          <UiButton
            v-for="tab in [false, true]"
            :id="`${name}-${tab ? 'preview' : 'text'}-tab`"
            :key="String(tab)"
            ref="tabs"
            class="tab"
            variant="borderless"
            role="tab"
            :aria-selected="preview === tab"
            :aria-controls="`${name}-panel`"
            :tabindex="preview === tab ? 0 : -1"
            @click="show(tab)"
          >
            {{ tab ? 'Preview' : 'Text' }}
          </UiButton>
        </div>
        <div :id="`${name}-panel`" role="tabpanel" :aria-labelledby="`${name}-${preview ? 'preview' : 'text'}-tab`">
          <!-- renderMarkdown escapes all HTML in the text. -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div v-if="preview && html" class="control box preview" tabindex="0" v-html="html" />
          <div v-else-if="preview" class="control box preview muted" tabindex="0">
            Nothing to preview yet.
          </div>
          <textarea
            v-show="!preview"
            :id="name"
            v-model="model"
            class="control input box"
            :name="name"
            :placeholder="placeholder"
            :maxlength="maxlength"
            :required="!optional"
            :aria-invalid="error ? true : undefined"
            :aria-describedby="describedBy"
          />
        </div>
      </div>
    </template>
    <template v-if="$slots.note" #note>
      <slot name="note" />
    </template>
  </UiField>
</template>

<style scoped>
.tabs {
  display: flex;
  width: fit-content;
  border: 2px solid var(--stroke-light);
  border-bottom: 0;
}
.tab[aria-selected='true'] {
  --glow: var(--glow-default);
}
.box {
  display: block;
  height: 197px;
}
textarea {
  min-height: 80px;
  resize: vertical;
}
textarea::-webkit-resizer {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='15' height='15' fill='%23fff'%3E%3Cpath d='m7.871 4.336-3.536 3.535-.707-.707 3.536-3.535zM7.871 1.507 1.507 7.871.8 7.164 7.164.8z'/%3E%3C/svg%3E") no-repeat;
}
.preview {
  overflow: auto;
  letter-spacing: normal;
  overflow-wrap: anywhere;
}
.preview:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: 3px;
}
.preview :deep(> :first-child) {
  margin-top: 0;
}
.preview :deep(:is(p, ul, ol, pre, blockquote, table)) {
  margin: 0 0 12px;
}
.preview :deep(:is(h1, h2, h3, h4, h5, h6)) {
  margin: 16px 0 8px;
  font-size: 18px;
  font-weight: 700;
  line-height: 25px;
}
.preview :deep(a) {
  color: var(--blue);
}
.preview :deep(pre) {
  overflow-x: auto;
}
</style>
