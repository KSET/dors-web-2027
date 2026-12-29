import { createTransport } from 'nodemailer'
import { createError, getRequestURL, useRuntimeConfig, type RequestEvent } from 'nuxt/server'

// The Host header can be forged, so production links use NUXT_APP_URL.
function appOrigin(event: RequestEvent) {
  const { appURL } = useRuntimeConfig()
  if (appURL) return appURL
  if (import.meta.dev) return getRequestURL(event).origin
  console.error('NUXT_APP_URL is not set')
  throw createError({ status: 503, statusText: 'Service Unavailable' })
}

interface Mail {
  subject: string
  intro: string
  link: { path: string, label: string }
  outro: string
}

export function sendConfirmationEmail(event: RequestEvent, email: string, token: string) {
  return sendEmail(event, email, {
    subject: 'Confirm your email for DORS 2027',
    intro: 'Someone, hopefully you, created a DORS 2027 account with this email address. To finish, open this link and enter the password you chose:',
    link: { path: `/confirm-email?token=${token}`, label: 'Confirm your email' },
    outro: 'The link works for 24 hours. If this was not you, ignore this email and no account will be created.',
  })
}

export function sendAccountExistsEmail(event: RequestEvent, email: string) {
  return sendEmail(event, email, {
    subject: 'You already have a DORS 2027 account',
    intro: 'Someone, hopefully you, tried to create a DORS 2027 account with this email address, but you already have one. Log in here:',
    link: { path: '/login', label: 'Log in' },
    outro: 'If you forgot your password, choose "Log in with email" and then "Forgot your password?". If this was not you, ignore this email. Your account has not changed.',
  })
}

export function sendPasswordResetEmail(event: RequestEvent, email: string, token: string) {
  return sendEmail(event, email, {
    subject: 'Reset your DORS 2027 password',
    intro: 'Someone, hopefully you, asked to reset the password of your DORS 2027 account. To choose a new password, open this link:',
    link: { path: `/reset-password?token=${token}`, label: 'Choose a new password' },
    outro: 'The link works for 1 hour. If this was not you, ignore this email and your password will stay the same.',
  })
}

export function sendEmailChangeEmail(event: RequestEvent, email: string, token: string) {
  return sendEmail(event, email, {
    subject: 'Confirm your new email for DORS 2027',
    intro: 'Someone, hopefully you, asked to use this email address for their DORS 2027 account. To confirm it, open this link:',
    link: { path: `/confirm-new-email?token=${token}`, label: 'Confirm your new email' },
    outro: 'The link works for 24 hours. If this was not you, ignore this email and nothing will change.',
  })
}

export function sendEmailChangeNoticeEmail(event: RequestEvent, email: string) {
  return sendEmail(event, email, {
    subject: 'Your DORS 2027 email is about to change',
    intro: 'Someone, hopefully you, asked to use a different email address for your DORS 2027 account. If this was you, ignore this email. If it was not, someone knows your password. Choose a new one right away, which also cancels the change:',
    link: { path: '/forgot-password', label: 'Reset your password' },
    outro: 'If you do not get an email with a link to reset it, the address was already changed. In that case, contact the DORS organisers.',
  })
}

export function sendSpeakerInvitationEmail(event: RequestEvent, email: string) {
  return sendEmail(event, email, {
    subject: 'You were added as a speaker for DORS 2027',
    intro: 'Someone added you as an additional speaker on their proposal for DORS 2027. To take part, create an account here:',
    link: { path: '/login', label: 'Create an account' },
    outro: 'If you did not expect this, ignore this email.',
  })
}

// Never include the name: anyone can send any text to any recipient that way.
async function sendEmail(event: RequestEvent, email: string, { subject, intro, link, outro }: Mail) {
  const href = new URL(link.path, appOrigin(event)).href
  const { smtpHost, smtpPort, smtpLogin, smtpKey, senderEmail, senderName } = useRuntimeConfig().brevo
  if (!smtpLogin || !smtpKey || !senderEmail) {
    if (import.meta.dev) {
      console.info(`Brevo is not configured. "${subject}" for ${email}: ${href}`)
      return
    }
    console.error('NUXT_BREVO_SMTP_LOGIN, NUXT_BREVO_SMTP_KEY or NUXT_BREVO_SENDER_EMAIL is not set')
    throw createError({ status: 503, statusText: 'Service Unavailable' })
  }

  const transport = createTransport({
    host: smtpHost,
    port: smtpPort,
    // Never send the key unencrypted. Only the tests use a server on this machine.
    requireTLS: smtpHost !== '127.0.0.1',
    auth: { user: smtpLogin, pass: smtpKey },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  })
  try {
    await transport.sendMail({
      from: { name: senderName, address: senderEmail },
      to: { name: '', address: email },
      subject,
      text: `${intro}\n\n${href}\n\n${outro}\n`,
      html: `<p>${intro}</p><p><a href="${href}">${link.label}</a></p><p>${outro}</p>`,
    })
  }
  catch (error) {
    const { code, responseCode } = error as { code?: string, responseCode?: number }
    console.error('Brevo did not accept the email:', responseCode ?? 'no response', code ?? '')
    throw formError(502, { message: 'We could not send the email. Try again in a few minutes.' })
  }
}
