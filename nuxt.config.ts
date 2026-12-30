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
    brevo: {
      smtpHost: 'smtp-relay.brevo.com',
      smtpPort: 587,
      smtpLogin: '',
      smtpKey: '',
      senderEmail: '',
      senderName: 'DORS 2027',
    },
    mattermost: { webhookUrl: '' },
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
    '/share-img.webp': dayCache,
    '/email-banner.jpg': dayCache,
    '/favicon.ico': dayCache,
    '/apple-touch-icon.png': dayCache,
    '/fonts/**': dayCache,
  },

  nitro: { compressPublicAssets: true },
  telemetry: false,
})
