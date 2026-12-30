import { createTransport } from 'nodemailer'
import { createError, getRequestURL, useRuntimeConfig, type RequestEvent } from 'nuxt/server'

// The Host header can be forged, so production links use NUXT_APP_URL.
export function appOrigin(event: RequestEvent) {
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
    intro: 'Thanks for signing up for DORS 2027. To finish creating your account, confirm your email and enter the password you chose:',
    link: { path: `/confirm-email?token=${token}`, label: 'Confirm your email' },
    outro: 'The link works for 24 hours. If you did not sign up, ignore this email and no account will be created.',
  })
}

export function sendWelcomeEmail(event: RequestEvent, email: string) {
  return sendEmail(event, email, {
    subject: 'Welcome to DORS 2027',
    intro: 'Your DORS 2027 account is ready. You can fill in your profile and propose a talk from your account page:',
    link: { path: '/account', label: 'Go to your account' },
    outro: 'If you did not create this account, contact the DORS organisers.',
  })
}

export function sendAccountExistsEmail(event: RequestEvent, email: string) {
  return sendEmail(event, email, {
    subject: 'You already have a DORS 2027 account',
    intro: 'This email address already has a DORS 2027 account, so you do not need to create a new one. Log in here:',
    link: { path: '/login', label: 'Log in' },
    outro: 'If you forgot your password, choose "Log in with email" and then "Forgot your password?". If you did not try to sign up, ignore this email. Your account has not changed.',
  })
}

export function sendPasswordResetEmail(event: RequestEvent, email: string, token: string) {
  return sendEmail(event, email, {
    subject: 'Reset your DORS 2027 password',
    intro: 'We received a request to reset the password of your DORS 2027 account. Choose a new password here:',
    link: { path: `/reset-password?token=${token}`, label: 'Choose a new password' },
    outro: 'The link works for 1 hour. If you did not ask for this, ignore this email and your password will stay the same.',
  })
}

export function sendEmailChangeEmail(event: RequestEvent, email: string, token: string) {
  return sendEmail(event, email, {
    subject: 'Confirm your new email for DORS 2027',
    intro: 'We received a request to use this email address for a DORS 2027 account. Confirm it here:',
    link: { path: `/confirm-new-email?token=${token}`, label: 'Confirm your new email' },
    outro: 'The link works for 24 hours. If you did not ask for this, ignore this email and nothing will change.',
  })
}

export function sendEmailChangeNoticeEmail(event: RequestEvent, email: string) {
  return sendEmail(event, email, {
    subject: 'Your DORS 2027 email is about to change',
    intro: 'We received a request to change the email address of your DORS 2027 account. If this was you, ignore this email. If it was not, someone knows your password. Choose a new one right away, which also cancels the change:',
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

export function sendProposalSubmittedEmail(event: RequestEvent, email: string, proposalId: string) {
  return sendEmail(event, email, {
    subject: 'We received your DORS 2027 proposal',
    intro: 'Thank you for submitting a proposal for DORS 2027. You can view it and make changes until the submission deadline:',
    link: { path: `/open-call?proposal=${proposalId}`, label: 'View your proposal' },
    outro: 'We will email you if there are any changes or questions.',
  })
}

// Never include the name: anyone can send any text to any recipient that way.
async function sendEmail(event: RequestEvent, email: string, { subject, intro, link, outro }: Mail) {
  const origin = appOrigin(event)
  const href = new URL(link.path, origin).href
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
      html: mailHtml({
        subject,
        intro,
        link: { href, label: link.label },
        outro,
        bannerUrl: new URL('/email-banner.jpg', origin).href,
      }),
    })
  }
  catch (error) {
    const { code, responseCode } = error as { code?: string, responseCode?: number }
    console.error('Brevo did not accept the email:', responseCode ?? 'no response', code ?? '')
    throw formError(502, { message: 'We could not send the email. Try again in a few minutes.' })
  }
}
