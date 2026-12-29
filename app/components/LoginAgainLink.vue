<script setup lang="ts">
// The proposal stays in the browser while logging in. Other forms would lose their changes, so they stay open.
const isProposal = useRoute().path.startsWith('/open-call')
</script>

<template>
  <NuxtLink class="login" :to="isProposal ? '/open-call/account' : '/login'" :target="isProposal ? undefined : '_blank'">
    {{ isProposal ? 'Log in again to continue' : 'Log in again in a new tab, then save here' }}
  </NuxtLink>
</template>

<style scoped>
.login {
  color: var(--error);
}
</style>
