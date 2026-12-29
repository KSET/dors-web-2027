<script setup lang="ts">
export interface ProfileForm {
  name: string
  biography: string
  picture: Attachment | null
  useGravatar: boolean
  availability: string[]
}

defineProps<{ errors: Record<string, string> }>()
const form = defineModel<ProfileForm>({ required: true })
</script>

<template>
  <div class="fields">
    <UiFormField v-model="form.name" name="name" label="Full Name" type="text" maxlength="100" autocomplete="name" placeholder="Enter your full name…" :error="errors.name">
      <template #note>
        Please enter the name you wish to be displayed publicly. This name will
        be used for all your proposals.
      </template>
    </UiFormField>
    <UiMarkdownField v-model="form.biography" name="biography" label="Biography" :maxlength="5000" placeholder="Tell us about yourself…" optional :error="errors.biography">
      <template #note>
        You can use Markdown here.
      </template>
    </UiMarkdownField>
    <UiFileField v-model="form.picture" name="picture" label="Profile picture" kind="profile-picture" :error="errors.picture">
      <template #note>
        We recommend uploading an image at least 400px wide. A square image
        works best as we display it in a circle in several places. Please do not
        upload files larger than {{ MAX_UPLOAD_MB }}MB!
      </template>
    </UiFileField>
    <UiCheckbox v-model="form.useGravatar" name="useGravatar" label="Retrieve profile picture via Gravatar">
      <template #note>
        If you have registered with an email address that has a Gravatar account,
        we can retrieve your profile picture from there.
      </template>
    </UiCheckbox>
    <AvailabilityField v-model="form.availability" :error="errors.availability" />
  </div>
</template>
