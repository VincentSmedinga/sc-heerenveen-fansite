'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { honeypotName, isOwnOrigin } from '#src/contact-message'
import { siteEnvironment } from '#src/env'
import { toHelpMail } from '#src/help-mail'
import { type HelpState, type HelpValues, readHelpValues, toHelpReaderMessage, validateHelp } from '#src/help-message'
import { findHelpPage } from '#src/help-page'
import { helpPath, helpRouteOf, parsePagePath } from '#src/help-routes'
import { MailError, sendMail } from '#src/mail'
import { urlOf } from '#src/metadata'
import { createLimit } from '#src/rate-limit'
import { saveReaderMessage } from '#src/reader-messages'

// At most ten messages an hour for the whole site, counted apart from those of Contact.
const limit = createLimit({ max: 10, perMilliseconds: 60 * 60 * 1000 })

/**
 * Handles the form Help mee, as `sendContactMessage` handles Contact: the origin check, the
 * trap for robots, the check of every answer, the limit and the mail. The page of the message
 * comes from the hidden field, and only when it is one of our pages. It never logs a visitor's
 * answers, not even when something fails.
 */
export async function sendHelpMessage(_previous: HelpState, formData: FormData): Promise<HelpState> {
  const values = readHelpValues(formData)
  const failed = { errors: {}, failure: 'send', values } as const
  const requestHeaders = await headers()

  if (
    !isOwnOrigin(requestHeaders.get('origin'), requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host'))
  ) {
    return failed
  }

  const trap = formData.get(honeypotName)
  const pagina = formData.get('pagina')

  if (trap !== null && trap !== '') {
    const path = parsePagePath(pagina)

    redirect(sentPath(path !== undefined && helpRouteOf(path) !== undefined ? path : undefined))
  }

  const errors = validateHelp(values)

  if (Object.keys(errors).length > 0) {
    return { errors, values }
  }

  if (!limit.take()) {
    return { errors: {}, failure: 'limit', values }
  }

  const page = await findHelpPage(pagina)

  // At the same time, so neither holds up the other. Each keeps the whole message, so the
  // visitor is only told that it failed when both did.
  const [mailed, saved] = await Promise.all([
    mail(values, page),
    saveReaderMessage(toHelpReaderMessage(values, page), 'The form Help mee'),
  ])

  if (!mailed && !saved) {
    return failed
  }

  redirect(sentPath(page?.path))
}

/** Mails the message and says whether that worked. */
async function mail(values: HelpValues, page: undefined | { name?: string; path: string }) {
  try {
    const address = page === undefined ? undefined : urlOf(page.path)

    await sendMail(
      toHelpMail(
        values,
        address === undefined ? undefined : { address, name: page?.name ?? address },
        siteEnvironment(),
      ),
    )

    return true
  } catch (error) {
    console.error(
      error instanceof MailError
        ? `The form Help mee could not send its mail: ${error.message}`
        : 'The form Help mee could not send its mail.',
    )

    return false
  }
}

/** The confirmation, which keeps the path of the page the visitor wrote about. */
function sentPath(path: string | undefined) {
  return path === undefined ? `${helpPath}/verstuurd` : `${helpPath}/verstuurd?pagina=${encodeURIComponent(path)}`
}
