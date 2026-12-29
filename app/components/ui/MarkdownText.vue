<script setup lang="ts">
// Only for the output of renderMarkdown, which escapes all HTML in the text.
defineProps<{ html: string }>()
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -->
  <div class="markdown" v-html="html" />
</template>

<style scoped>
.markdown {
  letter-spacing: normal;
  overflow-wrap: anywhere;
}
.markdown :deep(> :first-child) {
  margin-top: 0;
}
.markdown :deep(:is(p, ul, ol, pre, blockquote, table)) {
  margin: 0 0 12px;
}
.markdown :deep(:is(h1, h2, h3, h4, h5, h6)) {
  margin: 16px 0 8px;
  font-size: 18px;
  font-weight: 700;
  line-height: 25px;
}
.markdown :deep(a) {
  color: var(--blue-light);
}
.markdown :deep(pre) {
  overflow-x: auto;
}
</style>
