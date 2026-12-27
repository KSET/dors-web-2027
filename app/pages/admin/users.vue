<script setup lang="ts">
useHead({ title: 'Users' })

const route = useRoute()
const router = useRouter()
const search = computed(() => String([route.query.search].flat()[0] ?? '').trim())
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isSafeInteger(value) && value > 0 ? value : 1
})

// The fixed key keeps the current rows on screen while the next ones load.
const { data, error, status, refresh } = await useFetch('/api/admin/users', {
  key: 'admin-users',
  query: { search, page },
  lazy: true,
})
await useAdminAccess(error)

const term = ref(search.value)
watch(search, (value) => {
  term.value = value
})
watch(page, () => window.scrollTo(0, 0))

const loading = computed(() => status.value === 'pending' || status.value === 'idle')
const pageCount = computed(() => data.value ? Math.max(1, Math.ceil(data.value.total / data.value.pageSize)) : 1)
const summary = computed(() => {
  if (loading.value) return 'Loading users…'
  if (!data.value) return ''
  const { total } = data.value
  const count = `${total} ${total === 1 ? 'user' : 'users'}`
  return search.value ? `${count} matching “${search.value}”` : count
})

function usersLink(search: string, page = 1) {
  return router.resolve({
    path: '/admin/users',
    query: { search: search || undefined, page: page > 1 ? page : undefined },
  }).href
}

// A fixed time zone and unabbreviated months render the same on the server and in every browser.
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Zagreb',
})

function loginMethod({ hasPassword, hasGoogle }: { hasPassword: boolean, hasGoogle: boolean }) {
  if (hasPassword && hasGoogle) return 'Password and Google'
  return hasGoogle ? 'Google' : 'Password'
}
</script>

<template>
  <div class="users">
    <UiPageIntro title="Users">
      <p role="status">
        {{ summary }}
      </p>
    </UiPageIntro>

    <form class="search" role="search" action="/admin/users" @submit.prevent="navigateTo(usersLink(term.trim()))">
      <UiFormField v-model="term" name="search" label="Search by name or email" type="search" maxlength="100" autocomplete="off" :required="false" />
      <UiButton type="submit">
        Search
      </UiButton>
      <UiButton v-if="search" :to="usersLink('')" aria-current-value="false">
        Clear
      </UiButton>
    </form>

    <template v-if="error && !loading">
      <UiErrorText role="alert">
        {{ error.status === 422 ? 'This search does not work. Use at most 100 characters.' : 'The users could not be loaded. Try again in a few minutes.' }}
      </UiErrorText>
      <div>
        <UiButton @click="refresh()">
          Try again
        </UiButton>
      </div>
    </template>

    <template v-else-if="data">
      <div v-if="data.users.length" class="table" :class="{ loading }" role="region" aria-label="Users" tabindex="0" :aria-busy="loading">
        <table>
          <thead>
            <tr>
              <th scope="col">
                Name
              </th>
              <th scope="col">
                Email
              </th>
              <th scope="col">
                Login method
              </th>
              <th scope="col">
                Joined
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in data.users" :key="user.id">
              <td>{{ user.name }}</td>
              <td>{{ user.email }}</td>
              <td class="short">
                {{ loginMethod(user) }}
              </td>
              <td class="short">
                <time :datetime="user.createdAt">{{ dateFormat.format(new Date(user.createdAt)) }}</time>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else-if="!loading">
        <template v-if="data.total">
          Page {{ page }} does not exist. Go back to see the last page.
        </template>
        <template v-else-if="search">
          Nobody matches this search. Check the spelling or try a shorter term.
        </template>
        <template v-else>
          Nobody has created an account yet.
        </template>
      </p>

      <!-- These links share the path of this page, so NuxtLink would mark them as current. -->
      <nav v-if="pageCount > 1 || page > 1" class="pages" aria-label="Pages">
        <UiButton v-if="page > 1" :to="usersLink(search, Math.min(page - 1, pageCount))" aria-current-value="false">
          Previous
        </UiButton>
        <UiButton v-else disabled>
          Previous
        </UiButton>
        <span>Page {{ page }} of {{ pageCount }}</span>
        <UiButton v-if="page < pageCount" :to="usersLink(search, page + 1)" aria-current-value="false">
          Next
        </UiButton>
        <UiButton v-else disabled>
          Next
        </UiButton>
      </nav>
    </template>
  </div>
</template>

<style scoped>
.users {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 32px;
}
.search {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 8px;
}
.search > :first-child {
  flex: 1 1 240px;
  max-width: 440px;
}
.table {
  overflow-x: auto;
  transition: opacity 200ms ease-in-out;
}
.table:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: 3px;
}
.loading {
  opacity: 0.5;
}
table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
}
th,
td {
  padding: 12px 16px 12px 0;
  text-align: left;
  vertical-align: top;
  overflow-wrap: anywhere;
  border-bottom: 2px solid var(--stroke-light);
}
th {
  font-weight: 500;
  border-color: var(--stroke-highlight);
}
.short {
  white-space: nowrap;
}
.pages {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
</style>
