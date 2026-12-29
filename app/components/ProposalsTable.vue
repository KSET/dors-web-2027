<script setup lang="ts">
defineProps<{ proposals: { id: string, title: string, state: 'draft' | 'submitted' }[] }>()

const states = { draft: 'Draft', submitted: 'Submitted' }
const status = ref('')

const editPath = (id: string) => `/open-call?proposal=${id}`

async function copyLink(id: string) {
  try {
    await navigator.clipboard.writeText(new URL(editPath(id), location.origin).href)
    status.value = 'Link copied. It works only when you are logged in to this account.'
  }
  catch {
    status.value = 'The link could not be copied.'
  }
}
</script>

<template>
  <div class="proposals">
    <div class="scroll" role="region" aria-label="Your proposals" tabindex="0">
      <table>
        <thead>
          <tr>
            <th scope="col">
              Title
            </th>
            <th scope="col">
              State
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="{ id, title, state } in proposals" :key="id">
            <td>{{ title || 'Untitled' }}</td>
            <td>
              <div class="state">
                {{ states[state] }}
                <span class="actions">
                  <UiButton class="icon" :aria-label="`Copy link to ${title || 'Untitled'}`" title="Copy link" @click="copyLink(id)">
                    <UiIcon name="link" />
                  </UiButton>
                  <UiButton class="icon" :to="editPath(id)" :aria-label="`Edit ${title || 'Untitled'}`" title="Edit">
                    <UiIcon name="pencil" />
                  </UiButton>
                </span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="status" role="status">
      {{ status }}
    </p>
  </div>
</template>

<style scoped>
.proposals {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.scroll {
  max-height: 449px;
  overflow: auto;
}
.scroll:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: 3px;
}
table {
  width: 100%;
  table-layout: fixed;
  border-spacing: 0;
}
th,
td {
  box-sizing: border-box;
  height: 69px;
  padding: 0 12px;
  text-align: left;
  overflow-wrap: anywhere;
  border: solid var(--stroke-light);
  border-width: 0 1px 1px 0;
}
th {
  position: sticky;
  z-index: 1;
  top: 0;
  height: 35px;
  font-weight: 500;
  background: var(--black);
  border-width: 1px 1px 4px 0;
}
:is(th, td):first-child {
  border-left-width: 1px;
}
/* Just fits the buttons, which go below the state. */
th:last-child {
  width: 132px;
}
td {
  padding-block: 12px;
}
.state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.actions {
  display: flex;
  gap: 8px;
}
.icon {
  width: 44px;
  height: 44px;
  padding: 8px;
}
.status:empty {
  position: absolute;
}
@media (min-width: 768px) {
  th:first-child {
    width: 200px;
  }
  th:last-child {
    width: auto;
  }
}
</style>
