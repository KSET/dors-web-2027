import { sql } from 'drizzle-orm'
import { boolean, check, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text('password_hash'),
  googleId: text('google_id').unique(),
  // Raised on every password reset, which ends all older sessions.
  sessionVersion: integer('session_version').notNull().default(0),
  isAdmin: boolean('is_admin').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, table => [
  check('users_email_normalized', sql`${table.email} = lower(btrim(${table.email}))`),
  check('users_has_login_method', sql`${table.passwordHash} is not null or ${table.googleId} is not null`),
])

// Email is deliberately not unique, so nobody can reserve an address that is not theirs.
export const registrations = pgTable('registrations', {
  tokenHash: text('token_hash').primaryKey(),
  name: text().notNull(),
  email: text().notNull(),
  passwordHash: text('password_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})

export const passwordResets = pgTable('password_resets', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})

export type User = typeof users.$inferSelect
