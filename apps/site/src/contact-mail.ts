import type { siteOrigins } from '@fansite/shared/site-env'

import type { Mail } from './mail'

import { email } from './contact'
import { contactSubject, type ContactValues, subjects, toFullLink } from './contact-message'
import { frameMail } from './mail'
import { field, mailtoOf } from './reader-mail'

/**
 * The mail for the editors: the visitor's address as the reply address, and their answers in
 * a table with their message under it. Values must be valid.
 */
export function toMail(values: ContactValues, environment: keyof typeof siteOrigins): Mail {
  const subject = subjects.find(({ value }) => value === values.onderwerp)?.label ?? ''
  const address = values['e-mail'].trim()
  const link = toFullLink(values.link)

  return {
    ...frameMail({
      blocks: [
        {
          rows: [
            field('Naam', values.naam.trim()),
            field('E-mailadres', address, mailtoOf(address)),
            field('Onderwerp', subject),
            field('Link', link, link),
          ],
          type: 'fields',
        },
        { text: values.bericht.trim(), type: 'paragraph' },
      ],
      environment,
      environmentLine: false,
      heading: `Contact: ${subject.charAt(0).toLocaleLowerCase('nl')}${subject.slice(1)}`,
      subject: contactSubject(values),
    }),
    replyTo: address,
    to: email,
  }
}
