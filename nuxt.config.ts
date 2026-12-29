const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
}
const dayCache = { headers: { 'Cache-Control': 'public, max-age=86400' } }
const noStore = { headers: { 'Cache-Control': 'no-store' } }

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['nuxt-auth-utils'],

  runtimeConfig: {
    databaseUrl: '',
    uploadsDir: '.data/uploads',
    session: { maxAge: 60 * 60 * 24 * 7 },
    brevo: { apiKey: '', senderEmail: '', senderName: 'DORS 2027' },
    oauth: { google: { clientId: '', clientSecret: '' } },
  },

  routeRules: {
    '/**': { headers: securityHeaders },
    '/': { prerender: true, noScripts: true, headers: { 'Cache-Control': 'no-cache' } },
    '/login/**': noStore,
    '/register': noStore,
    '/confirm-email': noStore,
    '/forgot-password': noStore,
    '/reset-password': noStore,
    '/account': noStore,
    '/profile': noStore,
    '/confirm-new-email': noStore,
    '/open-call/**': noStore,
    '/admin/**': noStore,
    '/auth/**': noStore,
    '/api/**': noStore,
    '/coming-soon-landscape.webp': dayCache,
    '/coming-soon-portrait.webp': dayCache,
    '/favicon.ico': dayCache,
    '/apple-touch-icon.png': dayCache,
    '/fonts/**': dayCache,
  },

  nitro: { compressPublicAssets: true },
  telemetry: false,
})
