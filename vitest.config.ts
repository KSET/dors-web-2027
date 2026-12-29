import { fileURLToPath } from 'node:url'
import { defineVitestProject } from '@nuxt/test-utils/config'
import { defineConfig } from 'vitest/config'
import { testConference } from './test/conference.ts'

const alias = {
  '#shared': fileURLToPath(new URL('shared', import.meta.url)),
  '~': fileURLToPath(new URL('app', import.meta.url)),
}

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [testConference()],
        resolve: { alias },
        test: { name: 'unit', include: ['test/unit/**/*.test.ts'], environment: 'node' },
      },
      await defineVitestProject({
        plugins: [testConference()],
        test: {
          name: 'nuxt',
          include: ['test/nuxt/**/*.test.ts'],
          environment: 'nuxt',
          environmentOptions: { nuxt: { dotenv: { fileName: '.env.example' }, mock: { indexedDb: true } } },
        },
      }),
      {
        plugins: [testConference()],
        test: {
          name: 'api',
          include: ['test/api/**/*.test.ts'],
          environment: 'node',
          globalSetup: 'test/api/global-setup.ts',
          testTimeout: 20_000,
        },
      },
    ],
  },
})
