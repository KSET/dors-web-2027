# syntax=docker/dockerfile:1.4

FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=80
COPY --from=build /app/.output ./.output
COPY drizzle ./drizzle
USER node
EXPOSE 80
CMD ["node", ".output/server/index.mjs"]
