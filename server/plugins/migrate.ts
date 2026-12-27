import { migrate } from 'drizzle-orm/postgres-js/migrator'

const MAX_DELAY_MS = 30_000

export default defineNitroPlugin(() => {
  if (import.meta.dev || import.meta.prerender || !useRuntimeConfig().databaseUrl) return
  // Not awaited: the coming-soon page must work even when the database is down.
  void migrateUntilDone()
})

async function migrateUntilDone() {
  for (let delay = 1000; ; delay = Math.min(delay * 2, MAX_DELAY_MS)) {
    try {
      await migrate(useDb(), { migrationsFolder: './drizzle' })
      console.info('Database migrations are up to date')
      return
    }
    catch (error) {
      console.error(`Database migration failed, trying again in ${delay / 1000} s:`, error)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
}
