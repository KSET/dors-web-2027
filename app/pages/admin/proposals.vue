<script setup lang="ts">
useHead({ title: 'Proposals' })

type State = 'draft' | 'submitted'
const filters: { label: string, value?: State }[] = [
  { label: 'All' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'Drafts', value: 'draft' },
]

const route = useRoute()
const router = useRouter()
const search = computed(() => String([route.query.search].flat()[0] ?? '').trim())
const state = computed(() => filters.find(({ value }) => value && value === [route.query.state].flat()[0])?.value)
const user = computed(() => [route.query.user].flat()[0] || undefined)
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isSafeInteger(value) && value > 0 ? value : 1
})
const openId = computed(() => [route.query.proposal].flat()[0] || undefined)

const { data, error, status, refresh } = await useFetch('/api/admin/proposals', {
  key: 'admin-proposals',
  query: { search, state, user, page },
  lazy: true,
  transform: async ({ proposals, ...rest }) => ({
    ...rest,
    proposals: await Promise.all(proposals.map(async ({ abstract, notes, ...proposal }) => ({
      ...proposal,
      abstractHtml: await renderMarkdown(abstract),
      notesHtml: await renderMarkdown(notes),
    }))),
  }),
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
  if (loading.value) return 'Loading proposals…'
  if (!data.value) return ''
  const { total } = data.value
  return `${total} ${total === 1 ? 'proposal' : 'proposals'} found`
})
const countOf = (value?: State) => {
  if (!data.value) return undefined
  const { draft, submitted } = data.value.counts
  return value ? data.value.counts[value] : draft + submitted
}

function proposalsLink({ search, state, user, page = 1, proposal }: { search?: string, state?: State, user?: string, page?: number, proposal?: string }) {
  return router.resolve({
    path: '/admin/proposals',
    query: { search: search || undefined, state, user, page: page > 1 ? page : undefined, proposal },
  }).href
}
const openLink = (id?: string) => proposalsLink({ search: search.value, state: state.value, user: user.value, page: page.value, proposal: id })

const trackName = (id: string) => conference.tracks.find(track => track.id === id)?.name ?? (id || 'Not chosen')
</script>

<template>
  <AdminBrowser noun="proposal" :items="data?.proposals" :open-id="openId" :loading="loading" :failed="!!error" :title="({ title }) => title || 'Untitled'" :link="openLink">
    <template #controls>
      <h1>Proposals</h1>
      <p class="visually-hidden" role="status">
        {{ summary }}
      </p>

      <form class="search" role="search" action="/admin/proposals" @submit.prevent="navigateTo(proposalsLink({ search: term.trim(), state }))">
        <UiFormField v-model="term" name="search" label="Search by title, name or email" type="search" maxlength="100" autocomplete="off" :required="false" />
        <input v-if="state" type="hidden" name="state" :value="state">
        <UiButton type="submit">
          Search
        </UiButton>
      </form>

      <nav class="states" aria-label="State">
        <UiButton v-for="{ label, value } in filters" :key="label" :to="proposalsLink({ search, state: value, user })" :aria-current-value="value === state ? 'true' : 'false'">
          {{ label }} <span v-if="data" class="count">{{ countOf(value) }}</span>
        </UiButton>
      </nav>

      <div v-if="user" class="message">
        <p>Only the proposals of one user are shown.</p>
        <UiButton :to="proposalsLink({ search, state })" aria-current-value="false">
          Show everyone’s proposals
        </UiButton>
      </div>
    </template>

    <template #item="{ item: proposal }">
      <span>{{ proposal.author.name }}</span>
      <span v-if="proposal.state === 'draft'" class="draft">Draft</span>
      <span v-else>{{ trackName(proposal.track) }}</span>
    </template>

    <template #message>
      <div v-if="error && !loading" class="message">
        <UiErrorText role="alert">
          {{ error.status === 422 ? user ? 'This link does not work. Show everyone’s proposals instead.' : 'This search does not work. Use at most 100 characters.' : 'The proposals could not be loaded. Try again in a few minutes.' }}
        </UiErrorText>
        <div>
          <UiButton @click="refresh()">
            Try again
          </UiButton>
        </div>
      </div>
      <template v-else-if="data">
        <div v-if="!data.proposals.length && !loading" class="message">
          <p>
            <template v-if="data.total">
              Page {{ page }} does not exist. Go back to see the last page.
            </template>
            <template v-else-if="search">
              No proposal matches “{{ search }}”. Check the spelling or try a shorter term.
            </template>
            <template v-else>
              {{ user ? 'This user has' : 'There are' }} no {{ state === 'draft' ? 'drafts' : state ? 'submitted proposals' : 'proposals' }} yet.
            </template>
          </p>
          <div v-if="search && !data.total">
            <UiButton :to="proposalsLink({ state, user })" aria-current-value="false">
              Clear search
            </UiButton>
          </div>
        </div>
        <AdminPages :page="page" :page-count="pageCount" :link="page => proposalsLink({ search, state, user, page })" />
      </template>
      <p v-else-if="loading" aria-hidden="true">
        Loading proposals…
      </p>
    </template>

    <template #reader="{ item: proposal }">
      <header>
        <h2>{{ proposal.title || 'Untitled' }}</h2>
        <p>
          {{ proposal.author.name }}<br>
          <a :href="`mailto:${proposal.author.email}`">{{ proposal.author.email }}</a>
        </p>
      </header>

      <dl class="facts">
        <div>
          <dt>Track</dt>
          <dd>{{ trackName(proposal.track) }}</dd>
        </div>
        <div>
          <dt>State</dt>
          <dd v-if="proposal.submittedAt">
            Submitted <time :datetime="proposal.submittedAt">{{ formatDate(proposal.submittedAt) }}</time>
          </dd>
          <dd v-else>
            Draft, not submitted yet
          </dd>
        </div>
      </dl>

      <img v-if="proposal.image" :key="proposal.image.id" class="image" :src="`/api/uploads/${proposal.image.id}`" alt="Session image">

      <section>
        <h3>Abstract</h3>
        <UiMarkdownText v-if="proposal.abstractHtml" class="text" :html="proposal.abstractHtml" />
        <p v-else class="muted">
          Nothing written yet.
        </p>
      </section>

      <section v-if="proposal.notesHtml">
        <h3>Notes for the organiser</h3>
        <UiMarkdownText class="text" :html="proposal.notesHtml" />
      </section>

      <section>
        <h3>Details</h3>
        <dl class="details">
          <div>
            <dt>Additional speaker</dt>
            <dd>
              <a v-if="proposal.additionalSpeaker" :href="`mailto:${proposal.additionalSpeaker}`">{{ proposal.additionalSpeaker }}</a>
              <template v-else>
                None
              </template>
            </dd>
          </div>
          <div>
            <dt>Review material</dt>
            <dd>
              <a v-if="proposal.reviewMaterial" :href="`/api/uploads/${proposal.reviewMaterial.id}`">Download {{ proposal.reviewMaterial.name }}</a>
              <template v-else>
                None
              </template>
            </dd>
          </div>
          <div>
            <dt>Software licences</dt>
            <dd>{{ proposal.licences || 'Not filled in' }}</dd>
          </div>
          <div>
            <dt>Recording</dt>
            <dd>{{ proposal.recordingConsent ? 'Agreed' : 'Not agreed yet' }}</dd>
          </div>
          <div>
            <dt>Code of conduct</dt>
            <dd>{{ proposal.conductConsent ? 'Agreed' : 'Not agreed yet' }}</dd>
          </div>
        </dl>
      </section>
    </template>
  </AdminBrowser>
</template>

<style scoped>
.states {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.states > * {
  flex: 1 0 auto;
  padding-inline: 10px;
}
.states [aria-current='true'] {
  --glow: var(--glow-highlight);
  border-color: var(--stroke-highlight);
}
.count {
  color: rgb(255 255 255 / 65%);
  font-variant-numeric: tabular-nums;
}
.draft {
  padding-inline: 6px;
  outline: 1px dashed var(--stroke-highlight);
  outline-offset: -1px;
}
.image {
  display: block;
  max-width: 100%;
  max-height: 360px;
}
</style>
