<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Your profile' })

const { data, error, refresh, profile, saveProfile } = await useProfile()
await useEndedSession(error, '/login')

const contact = reactive({ matrixId: data.value?.matrixId ?? '', contactDetails: data.value?.contactDetails ?? '' })
const account = reactive({ currentPassword: '', email: data.value?.email ?? '', password: '', passwordRepeat: '' })
watch(data, (value) => {
  if (!value) return
  Object.assign(contact, { matrixId: value.matrixId, contactDetails: value.contactDetails })
  account.email = value.email
})

const status = reactive({ profile: '', contact: '', account: '' })

const profileForm = useFormSubmit(async () => {
  status.profile = ''
  await saveProfile()
  status.profile = 'Profile saved.'
})
const contactForm = useFormSubmit(async () => {
  status.contact = ''
  await $fetch('/api/profile', { method: 'PATCH', body: contact })
  status.contact = 'Answers saved.'
})
const accountForm = useFormSubmit(async () => {
  status.account = ''
  const newEmail = account.email
  const { emailSent, emailChangeCancelled } = await $fetch('/api/account', { method: 'PUT', body: account })
  // The new email is not in use yet. If it stayed here, the next save would ask for the change again.
  Object.assign(account, { currentPassword: '', email: data.value?.email ?? '', password: '', passwordRepeat: '' })
  status.account = emailSent
    ? `Saved. To finish changing your email, open the link that we sent to ${newEmail}.`
    : 'Account saved.'
  if (emailChangeCancelled) status.account += ' For your security, this cancelled the email change that you had not confirmed yet. To change your email, enter the new one again.'
})
const sections = { profile: profileForm, contact: contactForm, account: accountForm }
const pending = (name: keyof typeof sections) => sections[name].pending.value
const message = (name: keyof typeof sections) => sections[name].message.value
</script>

<template>
  <div v-if="data" class="column">
    <form class="profile" novalidate @submit.prevent="profileForm.submit">
      <UiPageIntro title="Your Profile">
        <p>This data will be displayed if your proposal is accepted. It is also visible to reviewers.</p>
      </UiPageIntro>
      <div class="save-group">
        <ProfileFields v-model="profile" :errors="profileForm.fields.value" />
        <SaveRow :pending="pending('profile')" :status="status.profile" :message="message('profile')" />
      </div>
    </form>
    <form class="section" novalidate @submit.prevent="contactForm.submit">
      <h2>We have some questions</h2>
      <ContactFields v-model:matrix-id="contact.matrixId" v-model:contact-details="contact.contactDetails" :errors="contactForm.fields.value" />
      <SaveRow :pending="pending('contact')" :status="status.contact" :message="message('contact')" />
    </form>
    <form class="section" method="post" novalidate @submit.prevent="accountForm.submit">
      <h2>Your Account</h2>
      <template v-if="data.hasPassword">
        <p>You can change your login data here.</p>
        <div class="fields">
          <UiFormField v-model="account.currentPassword" name="currentPassword" label="Current Password" type="password" autocomplete="current-password" placeholder="Enter your current password…" :error="accountForm.fields.value.currentPassword" />
          <UiFormField v-model="account.email" name="email" label="Email address" type="email" autocomplete="username" placeholder="Enter your email address…" :error="accountForm.fields.value.email">
            <template #note>
              Your email address will be used for password resets and notifications
              about your proposals.
            </template>
          </UiFormField>
          <UiFormField v-model="account.password" name="password" label="New password" type="password" autocomplete="new-password" placeholder="At least 8 characters" hint="Use at least 8 characters." optional :error="accountForm.fields.value.password" />
          <UiFormField v-model="account.passwordRepeat" name="passwordRepeat" label="New password (repeated)" type="password" autocomplete="new-password" placeholder="Repeat your new password…" optional :error="accountForm.fields.value.passwordRepeat" />
        </div>
        <SaveRow :pending="pending('account')" :status="status.account" :message="message('account')" />
      </template>
      <p v-else>
        You log in with Google as {{ data.email }}, so there is no password to change here.
      </p>
    </form>
    <div>
      <UiButton to="/account">
        Back
      </UiButton>
    </div>
  </div>
  <LoadError v-else title="Your Profile" @retry="refresh()">
    Your profile could not be loaded. Try again in a few minutes.
  </LoadError>
</template>

<style scoped>
.profile {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 60px;
}
.save-group {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
</style>
