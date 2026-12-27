import { defineConfig } from 'drizzle-kit'

try {
  process.loadEnvFile()
}
catch {
  // No .env file: rely on the environment.
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/database/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.NUXT_DATABASE_URL ?? '' },
})
