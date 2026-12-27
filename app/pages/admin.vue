<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Admin' })

const { data: account, error, refresh } = await useFetch('/api/account')
const accessError = computed(() => account.value && !account.value.isAdmin
  ? createError({ status: 403, statusText: 'Forbidden' })
  : error.value)
await useAdminAccess(accessError)

const links = [{ label: 'Admin', path: '/admin' }, ...adminSections]
</script>

<template>
  <div class="admin column">
    <template v-if="account?.isAdmin">
      <nav aria-label="Admin">
        <!-- NuxtLink sets aria-current="page" on the current page. -->
        <UiButton v-for="{ label, path } in links" :key="path" :to="path">
          {{ label }}
        </UiButton>
      </nav>
      <NuxtPage />
    </template>
    <template v-else>
      <UiPageIntro title="Admin">
        <UiErrorText role="alert">
          Your access could not be checked. Try again in a few minutes.
        </UiErrorText>
      </UiPageIntro>
      <div>
        <UiButton @click="refresh()">
          Try again
        </UiButton>
      </div>
    </template>
  </div>
</template>

<style scoped>
.admin {
  grid-template-columns: minmax(0, 1fr);
  gap: 32px;
}
nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
nav [aria-current='page'] {
  --glow: var(--glow-highlight);
  border-color: var(--stroke-highlight);
}
@media (min-width: 768px) {
  .admin {
    gap: 60px;
  }
}
</style>
