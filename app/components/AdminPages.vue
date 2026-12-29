<script setup lang="ts">
defineProps<{
  page: number
  pageCount: number
  link: (page: number) => string
}>()
</script>

<template>
  <!-- These links share the path of the current page, so NuxtLink would mark them as current. -->
  <nav v-if="pageCount > 1 || page > 1" aria-label="Pages">
    <UiButton v-if="page > 1" :to="link(Math.min(page - 1, pageCount))" aria-current-value="false">
      Previous
    </UiButton>
    <UiButton v-else disabled>
      Previous
    </UiButton>
    <span>Page {{ page }} of {{ pageCount }}</span>
    <UiButton v-if="page < pageCount" :to="link(page + 1)" aria-current-value="false">
      Next
    </UiButton>
    <UiButton v-else disabled>
      Next
    </UiButton>
  </nav>
</template>

<style scoped>
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
</style>
