<script setup lang="ts">
defineProps<{ errors: Record<string, string> }>()
const matrixId = defineModel<string>('matrixId', { required: true })
const contactDetails = defineModel<string>('contactDetails', { required: true })
</script>

<template>
  <div class="fields">
    <UiFormField v-model="matrixId" name="matrixId" label="Matrix ID" type="text" maxlength="255" autocapitalize="off" spellcheck="false" autocomplete="off" placeholder="Enter your Matrix ID…" optional :error="errors.matrixId">
      <template #note>
        If you have a Matrix account (mxid), you can specify it here. If you are
        given a role in the event, we use this to invite you to the correct
        rooms<template v-if="conference.chatUrl">
          on <a :href="conference.chatUrl" target="_blank" rel="noopener">{{ conference.chatUrl.replace(/^https?:\/\//, '') }}</a>
        </template>. The format is @username:homeserver.tld.
      </template>
    </UiFormField>
    <UiFormField v-model="contactDetails" name="contactDetails" label="Extra Contact Details" type="text" maxlength="300" autocomplete="off" placeholder="Enter other ways to reach you…" optional :error="errors.contactDetails">
      <template #note>
        Extra contact details (e.g. phone number). Not published.
      </template>
    </UiFormField>
  </div>
</template>
