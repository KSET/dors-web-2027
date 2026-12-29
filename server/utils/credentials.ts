import { z } from 'zod'

const email = z.string().trim().toLowerCase().max(254, 'This email address is too long.')
  .pipe(z.email('Enter a valid email address, like name@example.com.'))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.').max(128, 'Use at most 128 characters.'),
})

export const confirmSchema = z.object({
  token: z.string().max(100).default(''),
  password: loginSchema.shape.password,
})

export const forgotPasswordSchema = z.object({ email })

const newPassword = {
  password: z.string().min(8, 'Use at least 8 characters.').max(128, 'Use at most 128 characters.'),
  passwordRepeat: z.string().min(1, 'Repeat your password.'),
}

const passwordsMatch = (data: { password: string, passwordRepeat: string }) => data.password === data.passwordRepeat

const mismatch = {
  path: ['passwordRepeat'],
  message: 'The passwords do not match.',
  when: ({ value }: { value: unknown }) => {
    const { password, passwordRepeat } = (value ?? {}) as Record<string, unknown>
    return typeof password === 'string' && typeof passwordRepeat === 'string' && passwordRepeat !== ''
  },
}

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your full name.').max(100, 'Use at most 100 characters.'),
  email,
  ...newPassword,
}).refine(passwordsMatch, mismatch)

export const resetPasswordSchema = z.object({
  token: confirmSchema.shape.token,
  ...newPassword,
}).refine(passwordsMatch, mismatch)

export const accountSchema = z.object({
  currentPassword: loginSchema.shape.password,
  email,
  // Empty keeps the current password.
  password: z.union([z.literal(''), newPassword.password], 'Use 8 to 128 characters.'),
  passwordRepeat: z.string(),
}).refine(passwordsMatch, { path: ['passwordRepeat'], message: 'The passwords do not match.' })

export const confirmNewEmailSchema = z.object({ token: confirmSchema.shape.token })
