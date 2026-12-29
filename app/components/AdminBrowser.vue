<script setup lang="ts" generic="T extends { id: string }">
const props = defineProps<{
  noun: string
  items?: T[]
  openId?: string
  loading: boolean
  failed: boolean
  title: (item: T) => string
  link: (id?: string) => string
}>()
defineSlots<{
  controls: () => unknown
  item: (props: { item: T }) => unknown
  message: () => unknown
  reader: (props: { item: T }) => unknown
}>()

const openIndex = computed(() => props.openId ? props.items?.findIndex(({ id }) => id === props.openId) ?? -1 : 0)
const current = computed(() => props.items?.[openIndex.value])
const previous = computed(() => props.items?.[openIndex.value - 1])
const next = computed(() => current.value && props.items?.[openIndex.value + 1])
const reading = computed(() => props.openId && (current.value || (!props.loading && !props.failed)))

const list = useTemplateRef<HTMLElement>('list')
const reader = useTemplateRef<HTMLElement>('reader')

const isWide = () => matchMedia('(min-width: 900px)').matches

function scrollToCurrent() {
  if (reader.value && reader.value.getBoundingClientRect().top < 0) reader.value.scrollIntoView()
  if (props.openId) list.value?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' })
  else if (list.value) list.value.scrollTop = 0
}

watch(() => props.items, async () => {
  await nextTick()
  if (list.value) list.value.scrollTop = 0
  scrollToCurrent()
  if (props.openId && !isWide()) reader.value?.focus()
})

watch(() => props.openId, async (id, previousId) => {
  await nextTick()
  scrollToCurrent()
  if (isWide()) return
  if (id) reader.value?.focus()
  else if (previousId) list.value?.querySelector<HTMLElement>(`[data-id="${CSS.escape(previousId)}"]`)?.focus()
})
</script>

<template>
  <div class="browser" :class="{ reading }">
    <div class="browse">
      <slot name="controls" />
      <ul v-if="items?.length" ref="list" class="list" :class="{ loading }" :aria-busy="loading" :inert="loading">
        <li v-for="item in items" :key="item.id">
          <NuxtLink class="item" :to="link(item.id)" :data-id="item.id" :aria-current-value="item.id === current?.id ? 'true' : 'false'">
            <span class="item-title">{{ title(item) }}</span>
            <span class="item-facts">
              <slot name="item" :item="item" />
            </span>
          </NuxtLink>
        </li>
      </ul>
      <slot name="message" />
    </div>

    <article v-if="current || openId" ref="reader" class="reader" :class="{ loading }" tabindex="-1" :aria-label="current ? title(current) : noun">
      <UiButton class="back" :to="link()" aria-current-value="false">
        All {{ noun }}s
      </UiButton>
      <template v-if="current">
        <slot name="reader" :item="current" />
        <nav v-if="previous || next" class="steps" :inert="loading" :aria-label="`Other ${noun}s`">
          <UiButton v-if="previous" :to="link(previous.id)" aria-current-value="false">
            Previous {{ noun }}
          </UiButton>
          <UiButton v-if="next" class="next" :to="link(next.id)" aria-current-value="false">
            Next {{ noun }}
          </UiButton>
        </nav>
      </template>
      <p v-else-if="!loading && !failed">
        This {{ noun }} is not in this list. It may be on another page or no longer exist.
      </p>
    </article>
  </div>
</template>

<style scoped>
.browser {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.browse {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.browse > :deep(*) {
  flex: none;
}
.reading .browse,
.browser:not(.reading) .reader {
  display: none;
}
.browse :deep(.search) {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.browse :deep(.search > :first-child) {
  flex: 1;
  min-width: 0;
}
.browse :deep(.message) {
  display: grid;
  justify-items: start;
  gap: 16px;
}
.loading {
  opacity: 0.5;
}

.list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 2px solid var(--stroke-light);
}
.item {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  padding: 14px 16px;
  color: inherit;
  text-decoration: none;
  border-bottom: 2px solid var(--stroke-light);
}
.item:hover {
  background: rgb(255 255 255 / 6%);
}
.item:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: -2px;
}
.item-title {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.item-facts {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  font-size: 14px;
  line-height: 20px;
  color: rgb(255 255 255 / 65%);
  white-space: nowrap;
}
.item-facts > :deep(:first-child) {
  overflow: hidden;
  text-overflow: ellipsis;
}

.reader {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 32px;
  scroll-margin-top: 24px;
}
.reader:focus {
  outline: none;
}
.back {
  justify-self: start;
}
.reader :deep(header) {
  display: grid;
  gap: 12px;
}
.reader :deep(header h2) {
  font-size: 28px;
  line-height: 36px;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
  text-wrap: balance;
}
.reader :deep(section > h3) {
  margin: 0 0 12px;
  font-size: 18px;
  font-weight: 700;
  line-height: 25px;
}
.reader :deep(a:not(.control)) {
  color: var(--blue-light);
  text-underline-offset: 3px;
  overflow-wrap: anywhere;
}
.reader :deep(a:not(.control):focus-visible) {
  outline: 2px solid var(--white);
  outline-offset: 3px;
}
.reader :deep(:is(dl, dd)) {
  margin: 0;
}
.reader :deep(dt) {
  color: rgb(255 255 255 / 65%);
}
.reader :deep(.facts) {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 48px;
  padding-block: 16px;
  border-block: 2px solid var(--stroke-light);
}
.reader :deep(.text) {
  max-width: 68ch;
  font-size: 17px;
  line-height: 28px;
}
.reader :deep(.details) {
  display: grid;
  gap: 12px;
}
.reader :deep(.details > div) {
  display: grid;
  overflow-wrap: anywhere;
}
.steps {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 24px;
  border-top: 2px solid var(--stroke-light);
}
.next {
  margin-left: auto;
}

@media (min-width: 600px) {
  .reader :deep(.details > div) {
    grid-template-columns: 180px minmax(0, 1fr);
  }
}
@media (min-width: 900px) {
  .browser {
    grid-template-columns: 340px minmax(0, 1fr);
    align-items: start;
    gap: 56px;
  }
  .reading .browse {
    display: flex;
  }
  .browser:not(.reading) .reader {
    display: grid;
  }
  .back {
    display: none;
  }
  .reader :deep(header h2) {
    font-size: 34px;
    line-height: 42px;
  }
  .item[aria-current='true'] {
    background: radial-gradient(120% 190% at 50% 130%, #026bc7 35%, #0154a8 60%, #013366 100%);
  }
  .item[aria-current='true'] .item-facts {
    color: rgb(255 255 255 / 90%);
  }
}
@media (min-width: 900px) and (min-height: 640px) {
  .browse {
    position: sticky;
    top: 24px;
    max-height: calc(100dvh - 48px);
  }
  .browse > .list {
    flex: 0 1 auto;
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--stroke-highlight) transparent;
  }
}
</style>
