<script setup lang="ts">
const { data, error } = await useFetch('/api/admin/overview', { key: 'admin-overview' })
await useAdminAccess(error)

const figures = computed((): Record<string, string> => {
  if (!data.value) return {}
  const { users, proposals: { submitted, draft } } = data.value
  return {
    '/admin/users': `${users} ${users === 1 ? 'user' : 'users'}`,
    '/admin/proposals': `${submitted} submitted, ${draft} ${draft === 1 ? 'draft' : 'drafts'}`,
  }
})
</script>

<template>
  <div class="hub">
    <UiPageIntro title="Admin" />
    <ul>
      <li v-for="{ label, path, description } in adminSections" :key="path">
        <NuxtLink class="row" :to="path">
          <span class="label">{{ label }}</span>
          <span class="description">{{ description }}</span>
          <span v-if="figures[path]" class="figures">{{ figures[path] }}</span>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.hub {
  display: grid;
  gap: 24px;
}
ul {
  max-width: 640px;
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 2px solid var(--stroke-light);
}
.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 24px;
  padding: 14px 16px;
  color: var(--white);
  text-decoration: none;
  border-bottom: 2px solid var(--stroke-light);
}
.row:hover {
  background: rgb(255 255 255 / 6%);
}
.row:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: -2px;
}
.description,
.figures {
  font-size: 14px;
  line-height: 20px;
  color: rgb(255 255 255 / 65%);
}
.description {
  grid-row: 2;
  grid-column: 1 / -1;
}
.figures {
  align-self: center;
}
</style>
