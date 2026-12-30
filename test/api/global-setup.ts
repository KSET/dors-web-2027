import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import type { TestProject } from 'vitest/node'
import { SMTP_KEY, SMTP_LOGIN, startMailServer } from './mail-server'
import { startMattermostServer } from './mattermost-server'

const DATABASE = 'dors_test'
// Never read from NUXT_DATABASE_URL, which is the development database.
const databaseUrl = process.env.TEST_DATABASE_URL ?? `postgres://dors@127.0.0.1:5439/${DATABASE}`
const rootDir = resolve(import.meta.dirname, '../..')
const cacheDir = join(rootDir, 'node_modules/.cache/api-tests')
const serverEntry = join(cacheDir, 'output/server/index.mjs')

declare module 'vitest' {
  export interface ProvidedContext {
    baseUrl: string
    databaseUrl: string
    uploadsDir: string
    mailbox: string
    channel: string
  }
}

async function createDatabase() {
  const url = new URL(databaseUrl)
  // The database is dropped below, so never accept another name.
  if (url.pathname !== `/${DATABASE}`) throw new Error(`The API tests only run on a database named ${DATABASE}.`)
  url.pathname = '/postgres'
  const admin = postgres(url.href, { max: 1, connect_timeout: 5, onnotice: () => {} })
  try {
    await admin`select 1`
  }
  catch (error) {
    await admin.end()
    throw new Error('Cannot connect to Postgres. Start it with: docker compose -f compose.dev.yaml up -d --wait', { cause: error })
  }
  await admin.unsafe(`drop database if exists ${DATABASE} with (force)`)
  await admin.unsafe(`create database ${DATABASE}`)
  await admin.end()

  const client = postgres(databaseUrl, { max: 1, onnotice: () => {} })
  await migrate(drizzle(client), { migrationsFolder: join(rootDir, 'drizzle') })
  await client.end()
}

// In its own process, because Nuxt ends the process after a build.
async function build() {
  await rm(cacheDir, { recursive: true, force: true })
  const builder = spawn(process.execPath, [join(import.meta.dirname, 'build.mjs'), cacheDir], {
    cwd: rootDir,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production' },
  })
  let log = ''
  builder.stdout.on('data', chunk => log += chunk)
  builder.stderr.on('data', chunk => log += chunk)
  const [code] = await once(builder, 'close')
  if (code !== 0 || !existsSync(serverEntry)) throw new Error(`The build failed:\n${log}`)
}

function freePort() {
  return new Promise<number>((done, fail) => {
    const server = createServer().once('error', fail)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo
      server.close(() => done(port))
    })
  })
}

export default async function setup(project: TestProject) {
  await createDatabase()
  await build()

  const tempDir = await mkdtemp(join(tmpdir(), 'dors-api-tests-'))
  const uploadsDir = join(tempDir, 'uploads')
  const mailbox = join(tempDir, 'mailbox.jsonl')
  await writeFile(mailbox, '')
  const mailServer = await startMailServer(mailbox)
  const channel = join(tempDir, 'channel.jsonl')
  await writeFile(channel, '')
  const mattermostServer = await startMattermostServer(channel)
  const port = await freePort()
  const baseUrl = `http://127.0.0.1:${port}`

  // Only these variables: nothing from the developer's shell may reach the server.
  const server = spawn(process.execPath, ['--import', pathToFileURL(join(import.meta.dirname, 'preload.mjs')).href, serverEntry], {
    cwd: rootDir,
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: String(port),
      NUXT_DATABASE_URL: databaseUrl,
      NUXT_UPLOADS_DIR: uploadsDir,
      NUXT_APP_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
      NUXT_APP_URL: 'https://dors.test',
      NUXT_BREVO_SMTP_HOST: '127.0.0.1',
      NUXT_BREVO_SMTP_PORT: String(mailServer.port),
      NUXT_BREVO_SMTP_LOGIN: SMTP_LOGIN,
      NUXT_BREVO_SMTP_KEY: SMTP_KEY,
      NUXT_BREVO_SENDER_EMAIL: 'dors@example.com',
      NUXT_MATTERMOST_WEBHOOK_URL: mattermostServer.webhookUrl,
      NUXT_OAUTH_GOOGLE_CLIENT_ID: 'test',
      NUXT_OAUTH_GOOGLE_CLIENT_SECRET: 'test',
    },
  })
  let log = ''
  server.stdout.on('data', chunk => log += chunk)
  server.stderr.on('data', chunk => log += chunk)

  // A process killed by a signal has no exit code.
  const isRunning = () => server.exitCode === null && server.signalCode === null

  async function teardown() {
    if (isRunning()) {
      const closed = new Promise(done => server.once('exit', done))
      server.kill('SIGKILL')
      await closed
    }
    await mailServer.close()
    await mattermostServer.close()
    await rm(tempDir, { recursive: true, force: true })
  }

  const deadline = Date.now() + 20_000
  while (!await fetch(`${baseUrl}/api/_auth/session`).then(({ ok }) => ok, () => false)) {
    if (!isRunning() || Date.now() > deadline) {
      await teardown()
      throw new Error(`The tested server did not start:\n${log}`)
    }
    await new Promise(done => setTimeout(done, 100))
  }

  project.provide('baseUrl', baseUrl)
  project.provide('databaseUrl', databaseUrl)
  project.provide('uploadsDir', uploadsDir)
  project.provide('mailbox', mailbox)
  project.provide('channel', channel)
  return teardown
}
