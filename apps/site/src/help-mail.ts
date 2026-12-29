import type { siteOrigins } from '@fansite/shared/site-env'

import type { HelpValues } from './help-message'
import type { Mail } from './mail'

import { email } from './contact'
import { helpSubject } from './help-message'
import { frameMail } from './mail'
import { field, mailtoOf } from './reader-mail'

/**
 * The mail for the editors. `page` is the page the message is about, with its name (or its
 * address when it has none) and its full address. Values must be valid.
 */
export function toHelpMail(
  values: HelpValues,
  page: undefined | { address: string; name: string },
  environment: keyof typeof siteOrigins,
): Mail {
  const replyTo = values['e-mail'].trim()

  return {
    ...frameMail({
      blocks: [
        {
          rows: [
            { label: 'Pagina', value: page?.name ?? 'onbekend' },
            { href: page?.address, label: 'Adres', value: page?.address ?? 'onbekend' },
            field('Naam', values.naam.trim()),
            field('E-mailadres', replyTo, mailtoOf(replyTo)),
          ],
          type: 'fields',
        },
        { text: values.bericht.trim(), type: 'paragraph' },
      ],
      environment,
      environmentLine: false,
      subject: helpSubject(page),
    }),
    ...(replyTo === '' ? {} : { replyTo }),
    to: email,
  }
}
