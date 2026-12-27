<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Your account' })

const { clear } = useUserSession()
const { data: account, error, refresh } = await useFetch('/api/account')
const failed = ref(false)

// End the stale session, or /login would redirect back here.
if (error.value?.status === 401) await logOut()

async function logOut() {
  failed.value = false
  try {
    await clear()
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
    <div class="actions">
      <UiButton v-if="!account" @click="refresh()">
        Try again
      </UiButton>
      <UiButton v-if="account?.isAdmin" to="/admin">
        Admin
      </UiButton>
      <UiButton @click="logOut">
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
