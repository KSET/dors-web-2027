# DORS 2027

Website for DORS 2027 at [dors.kset.org](https://dors.kset.org): the coming-soon page, the speaker login and the form for proposing talks. Built with Nuxt, Drizzle and Postgres.

## Run it locally

You need Node 24.15 or later, pnpm and Docker.

1. Start Postgres: `docker compose -f compose.dev.yaml up -d`
2. Copy `.env.example` to `.env` and set:
   - `NUXT_DATABASE_URL` to `postgres://dors@127.0.0.1:5439/dors`
   - `NUXT_APP_SECRET` to the output of `openssl rand -base64 32`
3. Install dependencies: `pnpm install`
4. Create the tables: `pnpm db:migrate`
5. Start the app at http://localhost:3000: `pnpm dev`

Google login needs an OAuth client with the redirect URI `http://localhost:3000/auth/google`. Without Brevo settings, links from emails are printed in the terminal.

Uploaded files go to `.data/uploads`. Set `NUXT_UPLOADS_DIR` to use another folder.

## Set up the proposal form

Edit `shared/utils/conference.ts` to change the tracks, conference days, submission deadline and links. While a link is empty, the form leaves it out. Without a deadline, proposals stay open.

Every proposal is stored with the year of the conference days. For the next conference, change the days: older proposals stay in the database, but speakers no longer see them.

## Change the database

Edit `server/database/schema.ts`, run `pnpm db:generate --name what_changed`, then `pnpm db:migrate`. Commit the new files in `drizzle/`.

## Check your changes

Run `pnpm test`, `pnpm nuxt typecheck` and `pnpm build`.

The tests are in `test/`, and each part can run on its own:

- `pnpm test:unit`: validation, conference times and Markdown.
- `pnpm test:nuxt`: components, composables and route middleware, with a fake API.
- `pnpm test:api`: a production build of the server with a real database. It needs the Postgres container from above. Every run deletes and creates the database `dors_test`, and never uses the one from `.env`. Google logins are faked in `test/api/preload.mjs`, and emails go to a local server from `test/api/mail-server.ts`.

While you work, `pnpm test:watch` repeats the unit and Nuxt tests after every change.

## Deploy

Every push to `main` runs the tests, then builds the Docker image and deploys it to production. If a test fails, nothing is deployed. The app applies new migrations when it starts.

A push does not apply changes to `compose.yaml`: Watchtower only replaces the image and keeps the old container settings. When that file changes, copy it to the server and run `docker compose up -d` there **before** you push. This also applies to the first release with the proposal form: without the `uploads` volume, every later deploy deletes the uploaded files. To check that the volume is in use, run `docker compose exec frontend mount | grep /app/uploads` on the server.

### Production services

`compose.yaml` describes the production services. The variables it needs are listed in `.env.production.example`. Uploaded files are kept in its `uploads` volume, so back it up together with the database.
