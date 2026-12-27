import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { createError, isNuxtError, useRuntimeConfig } from 'nuxt/server'
import postgres from 'postgres'

let db: PostgresJsDatabase | undefined

export function useDb() {
  if (!db) {
    const { databaseUrl } = useRuntimeConfig()
    if (!databaseUrl) {
      console.error('NUXT_DATABASE_URL is not set')
      throw createError({ status: 503, statusText: 'Service Unavailable' })
    }
    db = drizzle(postgres(databaseUrl, { connect_timeout: 10 }))
  }
  return db
}

// Log only the error code: Drizzle error messages contain query parameters, password hashes included.
export async function queryDb<T>(run: (db: PostgresJsDatabase) => PromiseLike<T>, timeoutMs?: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const result = run(useDb())
    if (!timeoutMs) return await result
    return await Promise.race([
      result,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(Object.assign(new Error('Timed out'), { code: 'TIMEOUT' })), timeoutMs)
      }),
    ])
  }
  catch (error) {
    if (isNuxtError(error)) throw error
    const { code, cause } = error as { code?: string, cause?: { code?: string } }
    console.error('Database query failed:', cause?.code ?? code ?? 'unknown error')
    throw createError({ status: 503, statusText: 'Service Unavailable' })
  }
  finally {
    clearTimeout(timer)
  }
}
