// Builds the app into its own folders, so that .nuxt and .output stay as they are.
import { join } from 'node:path'
import { buildNuxt, loadNuxt } from 'nuxt/kit'
import { testConference } from '../conference.ts'

const cacheDir = process.argv[2]

const conference = testConference()

// Nuxt only logs uncaught errors and ends with code 0, so the failure is reported here.
try {
  const nuxt = await loadNuxt({
    cwd: process.cwd(),
    // Keeps the developer's .env out of the build.
    dotenv: { fileName: '.env.example' },
    overrides: {
      dev: false,
      buildDir: join(cacheDir, 'nuxt'),
      nitro: {
        output: { dir: join(cacheDir, 'output') },
        rollupConfig: { plugins: [conference] },
      },
    },
  })
  await buildNuxt(nuxt)
  if (!conference.replaced) throw new Error('The conference settings were not replaced for the tests.')
  await nuxt.close()
}
catch (error) {
  console.error(error)
  process.exit(1)
}
