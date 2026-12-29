<script setup lang="ts">
definePageMeta({ middleware: ['guest', 'not-proposing'] })
useHead({ title: 'Create an account with email' })
</script>

<template>
  <RegisterForm back="/login" />
</template>
