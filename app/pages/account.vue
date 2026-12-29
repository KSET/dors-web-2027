<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Your account' })

const { clear } = useUserSession()
const { reset, startNew } = useProposalForm()
const [
  { data: account, error, refresh },
  { data: proposals, error: proposalsError, refresh: refreshProposals },
] = await Promise.all([
  useFetch('/api/account'),
  useFetch('/api/proposals', { key: 'proposals' }),
])
const failed = ref(false)

// End the stale session, or /login would redirect back here.
if (error.value?.status === 401) await logOut(true)

async function retry() {
  await Promise.all([refresh(), refreshProposals()])
  if (error.value?.status === 401) await logOut(true)
}

async function logOut(sessionEnded = false) {
  failed.value = false
  try {
    await clear()
    // Others who use this browser must not see the proposal. If the session just ended, its owner can still finish it.
    if (import.meta.client && !sessionEnded) await reset()
    clearNuxtData()
    await navigateTo('/login')
  }
  catch {
    failed.value = true
  }
}
</script>

<template>
  <div class="column">
    <UiPageIntro :title="account?.name ?? 'Your account'">
      <p v-if="account">
        You are logged in as {{ account.email }}.
      </p>
      <UiErrorText v-else role="alert">
        Your account could not be loaded. Try again in a few minutes.
      </UiErrorText>
      <UiErrorText role="alert">
        {{ failed ? 'Logging out did not work. Try again.' : '' }}
      </UiErrorText>
    </UiPageIntro>
    <ProposalsTable v-if="proposals?.length" :proposals="proposals" />
    <UiErrorText v-else-if="account && proposalsError" role="alert">
      Your proposals could not be loaded. Try again in a few minutes.
    </UiErrorText>
    <div class="actions">
      <UiButton v-if="!account || proposalsError" @click="retry">
        Try again
      </UiButton>
      <template v-if="account">
        <UiButton @click="startNew">
          Create a new proposal
        </UiButton>
        <UiButton to="/profile">
          Your profile
        </UiButton>
      </template>
      <UiButton v-if="account?.isAdmin" to="/admin">
        Admin
      </UiButton>
      <UiButton @click="logOut()">
        Log out
      </UiButton>
    </div>
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
</style>
