<script setup lang="ts">
import type { NuxtError } from '#app'

useHead({ title: 'Users' })

const route = useRoute()
const router = useRouter()
const search = computed(() => String([route.query.search].flat()[0] ?? '').trim())
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isSafeInteger(value) && value > 0 ? value : 1
})
const openId = computed(() => [route.query.user].flat()[0] || undefined)

// The fixed key keeps the current rows on screen while the next ones load.
const { data, error, status, refresh } = await useFetch('/api/admin/users', {
  key: 'admin-users',
  query: { search, page },
  lazy: true,
  transform: async ({ users, ...rest }) => ({
    ...rest,
    users: await Promise.all(users.map(async ({ biography, availability, ...user }) => ({
      ...user,
      biographyHtml: await renderMarkdown(biography),
      availability: describeAvailability(availability),
    }))),
  }),
})
await useAdminAccess(error)

const accessError = ref<NuxtError<unknown>>()
await useAdminAccess(accessError)

const access = useTemplateRef('access')
const notice = useTemplateRef<HTMLElement>('notice')
const failure = ref('')

async function saveAdmin({ id, name }: { id: string, name: string }, isAdmin: boolean) {
  const opened = access.value
  failure.value = ''
  try {
    await $fetch(`/api/admin/users/${id}/${isAdmin ? 'make-admin' : 'remove-admin'}`, { method: 'POST' })
  }
  catch (error) {
    accessError.value = error as NuxtError<unknown>
    if (access.value !== opened) {
      failure.value = `${name} could not be ${isAdmin ? 'made' : 'removed as'} an admin. ${readFormError(error).message}`
      await nextTick()
      notice.value?.scrollIntoView({ block: 'nearest' })
    }
    throw error
  }
  if (data.value) {
    data.value = { ...data.value, users: data.value.users.map(user => user.id === id ? { ...user, isAdmin } : user) }
  }
  if (loading.value) void refresh()
  await nextTick()
}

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

function usersLink(search: string, page = 1, user?: string) {
  return router.resolve({
    path: '/admin/users',
    query: { search: search || undefined, page: page > 1 ? page : undefined, user },
  }).href
}
const openLink = (id?: string) => usersLink(search.value, page.value, id)

function loginMethod({ hasPassword, hasGoogle }: { hasPassword: boolean, hasGoogle: boolean }) {
  if (hasPassword && hasGoogle) return 'Password and Google'
  return hasGoogle ? 'Google' : 'Password'
}

const proposalLink = (user: string, proposal: string) => router.resolve({ path: '/admin/proposals', query: { user, proposal } }).href
</script>

<template>
  <div class="users">
    <div ref="notice" class="notice" role="alert">
      <UiErrorText v-if="failure">
        {{ failure }}
      </UiErrorText>
    </div>
    <AdminBrowser noun="user" :items="data?.users" :open-id="openId" :loading="loading" :failed="!!error" :title="({ name }) => name" :link="openLink">
      <template #controls>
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
        </form>
      </template>

      <template #item="{ item: user }">
        <span>{{ user.email }}</span>
        <span v-if="user.isAdmin" class="tag">Admin</span>
      </template>

      <template #message>
        <div v-if="error && !loading" class="message">
          <UiErrorText role="alert">
            {{ error.status === 422 ? 'This search does not work. Use at most 100 characters.' : 'The users could not be loaded. Try again in a few minutes.' }}
          </UiErrorText>
          <UiButton @click="refresh()">
            Try again
          </UiButton>
        </div>
        <template v-else-if="data">
          <div v-if="!data.users.length && !loading" class="message">
            <p>
              <template v-if="data.total">
                Page {{ page }} does not exist. Go back to see the last page.
              </template>
              <template v-else-if="search">
                Nobody matches “{{ search }}”. Check the spelling or try a shorter term.
              </template>
              <template v-else>
                Nobody has created an account yet.
              </template>
            </p>
            <UiButton v-if="search && !data.total" :to="usersLink('')" aria-current-value="false">
              Clear search
            </UiButton>
          </div>
          <AdminPages :page="page" :page-count="pageCount" :link="page => usersLink(search, page)" />
        </template>
      </template>

      <template #reader="{ item: user }">
        <header class="person">
          <img v-if="user.pictureId" :key="user.pictureId" class="picture" :src="`/api/uploads/${user.pictureId}`" alt="Profile picture">
          <div>
            <h2>{{ user.name }}</h2>
            <a :href="`mailto:${user.email}`">{{ user.email }}</a>
          </div>
        </header>

        <dl class="facts">
          <div>
            <dt>Login</dt>
            <dd>{{ loginMethod(user) }}</dd>
          </div>
          <div>
            <dt>Joined</dt>
            <dd><time :datetime="user.createdAt">{{ formatDate(user.createdAt) }}</time></dd>
          </div>
          <div v-if="user.isAdmin">
            <dt>Access</dt>
            <dd>Admin</dd>
          </div>
        </dl>

        <section>
          <h3>Biography</h3>
          <UiMarkdownText v-if="user.biographyHtml" class="text" :html="user.biographyHtml" />
          <p v-else class="muted">
            Nothing written yet.
          </p>
        </section>

        <section>
          <h3>Proposals</h3>
          <ul v-if="user.proposals.length" class="proposals">
            <li v-for="{ id, title, state } in user.proposals" :key="id">
              <NuxtLink :to="proposalLink(user.id, id)">
                {{ title || 'Untitled' }}
              </NuxtLink>
              <span>{{ state === 'draft' ? 'Draft' : 'Submitted' }}</span>
            </li>
          </ul>
          <p v-else class="muted">
            No proposals for this conference.
          </p>
        </section>

        <section>
          <h3>Availability</h3>
          <dl v-if="user.availability.length" class="details">
            <div v-for="{ day, text } in user.availability" :key="day">
              <dt>{{ day }}</dt>
              <dd>{{ text }}</dd>
            </div>
          </dl>
          <p v-else class="muted">
            Not filled in.
          </p>
        </section>

        <section>
          <h3>Contact</h3>
          <dl class="details">
            <div>
              <dt>Matrix ID</dt>
              <dd>{{ user.matrixId || 'Not filled in' }}</dd>
            </div>
            <div>
              <dt>Extra contact details</dt>
              <dd>{{ user.contactDetails || 'Not filled in' }}</dd>
            </div>
            <div v-if="user.useGravatar">
              <dt>Profile picture</dt>
              <dd>Asked to use the one from Gravatar</dd>
            </div>
          </dl>
        </section>

        <AdminAccess ref="access" :key="user.id" :user="user" :save="isAdmin => saveAdmin(user, isAdmin)" />
      </template>
    </AdminBrowser>
  </div>
</template>

<style scoped>
.users {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.notice {
  scroll-margin-top: 24px;
}
.notice:not(:empty) {
  margin-bottom: 24px;
}
.tag {
  padding-inline: 6px;
  outline: 1px solid var(--stroke-highlight);
  outline-offset: -1px;
}
.person {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
}
.person > :only-child {
  grid-column: 1 / -1;
}
.picture {
  width: 96px;
  height: 96px;
  margin-right: 8px;
  object-fit: cover;
  border-radius: 50%;
}
.proposals {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.proposals li {
  display: flex;
  justify-content: space-between;
  gap: 24px;
}
</style>
