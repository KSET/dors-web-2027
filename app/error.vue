<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.status === 404)
const forbidden = computed(() => props.error.status === 403)
const title = computed(() => {
  if (notFound.value) return 'Page not found'
  return forbidden.value ? 'No access' : 'Something went wrong'
})
useHead({ title })

function reload() {
  window.location.reload()
}
</script>

<template>
  <NuxtLayout name="default">
    <div class="column">
      <h1>{{ title }}</h1>
      <p v-if="notFound">
        This page does not exist.
      </p>
      <p v-else-if="forbidden">
        Your account does not have access to this page.
      </p>
      <p v-else>
        This is a problem on our side and should pass soon. Try again in a few minutes.
      </p>
      <div>
        <UiButton v-if="notFound" to="/" external>
          Back
        </UiButton>
        <UiButton v-else-if="forbidden" to="/account" external>
          Your account
        </UiButton>
        <UiButton v-else @click="reload">
          Try again
        </UiButton>
      </div>
    </div>
  </NuxtLayout>
</template>
