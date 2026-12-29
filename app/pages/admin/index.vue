<template>
  <div class="hub">
    <UiPageIntro title="Admin" />
    <ul>
      <li v-for="{ label, path, description } in adminSections" :key="path">
        <NuxtLink class="control card" :to="path">
          <span class="label">{{ label }}</span>
          <span>{{ description }}</span>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.hub {
  display: grid;
  gap: 32px;
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.card {
  display: grid;
  align-content: start;
  gap: 8px;
  height: 100%;
  padding: 16px;
  text-decoration: none;
}
.card:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: 3px;
}
.label {
  font-size: 22px;
  line-height: 30px;
}
</style>
