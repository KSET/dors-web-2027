<script setup lang="ts">
const props = defineProps<{
  user: { id: string, name: string, email: string, isAdmin: boolean }
  save: (isAdmin: boolean) => Promise<unknown>
}>()

const { user: me } = useUserSession()
const isMe = computed(() => props.user.id === me.value?.id)

const confirming = ref(false)
const removing = ref(false)
const status = ref('')
const section = useTemplateRef<HTMLElement>('section')
const question = useTemplateRef<HTMLElement>('question')

const { pending, message, submit } = useFormSubmit(async () => {
  await props.save(!removing.value)
  confirming.value = false
  status.value = `${props.user.name} is ${removing.value ? 'no longer' : 'now'} an admin.`
  await nextTick()
  section.value?.focus()
})

async function open() {
  removing.value = props.user.isAdmin
  confirming.value = true
  await nextTick()
  question.value?.focus()
}

async function cancel() {
  if (pending.value) return
  confirming.value = false
  message.value = ''
  await nextTick()
  section.value?.querySelector('button')?.focus()
}
</script>

<template>
  <section ref="section" class="admin-access" tabindex="-1" aria-labelledby="admin-access-title">
    <h3 id="admin-access-title">
      Admin access
    </h3>
    <div class="content">
      <p role="status" :class="{ muted: !status }">
        {{ status || (isMe ? 'You cannot remove your own admin access.' : user.isAdmin ? 'Can open the admin pages.' : 'Not an admin.') }}
      </p>
      <div v-if="confirming" class="confirmation" role="group" aria-labelledby="admin-access-question" @keydown.esc="cancel">
        <div id="admin-access-question" ref="question" tabindex="-1">
          <p class="question">
            {{ removing ? `Remove ${user.name} as an admin?` : `Make ${user.name} an admin?` }}
          </p>
          <p>{{ user.email }}</p>
          <p v-if="removing">
            They will no longer be able to open the admin pages. You can make them an admin again later.
          </p>
          <p v-else>
            Admins can see all users’ details and all proposals. They can also add and remove other admins.
          </p>
        </div>
        <div class="actions">
          <UiButton variant="primary" :aria-disabled="pending || undefined" @click="submit">
            {{ pending ? 'Saving…' : removing ? 'Remove admin' : 'Make admin' }}
          </UiButton>
          <UiButton :aria-disabled="pending || undefined" @click="cancel">
            Cancel
          </UiButton>
        </div>
        <UiErrorText class="error" role="alert">
          {{ message }}
        </UiErrorText>
      </div>
      <UiButton v-else-if="!isMe" @click="open">
        {{ user.isAdmin ? 'Remove admin' : 'Make admin' }}
      </UiButton>
    </div>
  </section>
</template>

<style scoped>
.content,
.confirmation {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
  gap: 16px;
}
.confirmation {
  justify-self: stretch;
  max-width: 560px;
  padding: 24px;
  border: 2px solid var(--stroke-highlight);
}
#admin-access-question {
  display: grid;
  gap: 8px;
}
.question {
  font-size: 18px;
  font-weight: 700;
  line-height: 25px;
  text-wrap: balance;
}
.admin-access:focus,
#admin-access-question:focus {
  outline: none;
}
.error:empty {
  position: absolute;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
