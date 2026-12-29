import { sql } from 'drizzle-orm'
import { bigint, boolean, check, index, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { uploadKinds } from '../../shared/utils/proposal'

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

export const emailChanges = pgTable('email_changes', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  email: text().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})

export const uploadKind = pgEnum('upload_kind', uploadKinds)

// The content is a file in the uploads folder, named after the id.
export const uploads = pgTable('uploads', {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: uploadKind().notNull(),
  name: text().notNull(),
  type: text().notNull(),
  size: bigint({ mode: 'number' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, table => [index('uploads_user_id_index').on(table.userId)])

// The display name is users.name.
export const profiles = pgTable('profiles', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  biography: text().notNull().default(''),
  pictureId: uuid('picture_id').references(() => uploads.id, { onDelete: 'set null' }),
  useGravatar: boolean('use_gravatar').notNull().default(false),
  // Half hours in the event time zone, like 2027-04-06T09:00.
  availability: text().array().notNull().default([]),
  matrixId: text('matrix_id').notNull().default(''),
  contactDetails: text('contact_details').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const proposalState = pgEnum('proposal_state', ['draft', 'submitted'])

export const proposals = pgTable('proposals', {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // The year of the conference, not of the submission.
  year: integer().notNull(),
  state: proposalState().notNull().default('draft'),
  title: text().notNull(),
  track: text().notNull(),
  abstract: text().notNull(),
  notes: text().notNull(),
  additionalSpeaker: text('additional_speaker').notNull(),
  // The last address that got an invitation, so that a failed one is sent again on the next save.
  invitedSpeaker: text('invited_speaker').notNull().default(''),
  licences: text().notNull(),
  recordingConsent: boolean('recording_consent').notNull(),
  conductConsent: boolean('conduct_consent').notNull(),
  imageId: uuid('image_id').references(() => uploads.id, { onDelete: 'set null' }),
  reviewMaterialId: uuid('review_material_id').references(() => uploads.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
}, table => [index('proposals_user_id_index').on(table.userId)])

export type User = typeof users.$inferSelect
