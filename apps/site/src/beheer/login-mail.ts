import type { siteOrigins } from '@fansite/shared/site-env'

import type { LoginMail } from '../login/request'

import { siteEnvironment } from '../env'
import { frameMail, sendMail } from '../mail'
import { linkLifetime } from './sessions'

/** The mail with the login link. */
export function loginMail(url: string, code: string, environment: keyof typeof siteOrigins) {
  return frameMail({
    blocks: [
      {
        text: 'Je vroeg om een link om in te loggen bij het beheer van de sc Heerenveen Fansite. Gebruik de link of vul de code in.',
        type: 'paragraph',
      },
      { href: url, text: 'Inloggen bij het beheer', type: 'link' },
      {
        text: 'Open je het beheer als app op het beginscherm? Vul dan deze code in op de pagina waar je nu bent:',
        type: 'paragraph',
      },
      { code, type: 'code' },
      { text: `De link en de code werken ${linkLifetime / 60_000} minuten en één keer.`, type: 'paragraph' },
      {
        lead: 'Vroeg je hier niet zelf om?',
        text: 'Dan hoef je niets te doen. Zonder de link of de code komt niemand in je account.',
        type: 'paragraph',
      },
    ],
    environment,
    environmentLine: false,
    heading: 'Inloggen bij het beheer',
    subject: 'Inloggen bij het beheer van de sc Heerenveen Fansite',
  })
}

/**
 * Mails the login link. Locally, without the settings of a mail server, sendMail writes the
 * mail in the log of `pnpm dev` and sends nothing, which is how a developer gets the link.
 */
export async function sendLoginMail({ code, to, url }: LoginMail) {
  await sendMail({ ...loginMail(url, code, siteEnvironment()), to })
}
