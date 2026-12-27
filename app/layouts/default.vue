<script setup lang="ts">
import '~/assets/css/speakers.css'

useHead({
  htmlAttrs: { lang: 'en' },
  titleTemplate: title => title ? `${title} | DORS 2027` : 'DORS 2027',
  meta: [{ name: 'theme-color', content: '#00080e' }],
  link: [
    { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    { rel: 'preload', href: '/fonts/manrope-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossorigin: '' },
  ],
})
</script>

<template>
  <div class="speakers">
    <GlassHeader />
    <main class="speakers-main">
      <slot />
    </main>
  </div>
</template>
