<script setup lang="ts">
definePageMeta({ layout: false })

useHead({
  htmlAttrs: { lang: 'hr', class: 'coming-soon-page' },
  title: 'DORS 2027 — 6. — 7. 4. 2027.',
  meta: [
    { name: 'description', content: 'DORS 2027, 6. — 7. 4. 2027., Fakultet elektrotehnike i računarstva.' },
    { property: 'og:title', content: 'DORS 2027' },
    { property: 'og:description', content: '6. — 7. 4. 2027., Fakultet elektrotehnike i računarstva. Uskoro više informacija!' },
    { property: 'og:image', content: 'coming-soon-landscape.webp' },
    { property: 'og:image:width', content: '3840' },
    { property: 'og:image:height', content: '2160' },
    { name: 'theme-color', content: '#000510' },
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  ],
})
</script>

<template>
  <picture class="coming-soon">
    <source media="(max-aspect-ratio: 6/5)" srcset="/coming-soon-portrait.webp">
    <img src="/coming-soon-landscape.webp" width="3840" height="2160" alt="DORS, 6. — 7. 4. 2027., Fakultet elektrotehnike i računarstva. Uskoro više informacija!">
  </picture>
</template>

<style>
html.coming-soon-page,
html.coming-soon-page body {
  margin: 0;
  height: 100%;
  background: #000510;
  overflow: hidden;
}
.coming-soon,
.coming-soon img {
  display: block;
  width: 100vw;
  height: 100vh;
  object-fit: cover;
  object-position: left top;
}
@supports (height: 100dvh) {
  .coming-soon,
  .coming-soon img {
    height: 100dvh;
  }
}
</style>
