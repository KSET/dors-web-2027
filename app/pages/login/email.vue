<script setup lang="ts">
definePageMeta({ middleware: ['guest', 'not-proposing'] })
useHead({ title: 'Log in with email' })
</script>

<template>
  <LoginForm back="/login" />
</template>
