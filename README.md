# DORS 2027

Website for DORS 2027 at [dors.kset.org](https://dors.kset.org): the coming-soon page and the speaker login. Built with Nuxt, Drizzle and Postgres.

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

## Change the database

Edit `server/database/schema.ts`, run `pnpm db:generate --name what_changed`, then `pnpm db:migrate`. Commit the new files in `drizzle/`.

## Check your changes

Run `pnpm nuxt typecheck` and `pnpm build`.

## Deploy

Every push to `main` builds the Docker image and deploys it to production. The app applies new migrations when it starts.

`compose.yaml` describes the production services. The variables it needs are listed in `.env.production.example`.
