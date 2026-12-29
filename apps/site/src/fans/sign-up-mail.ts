import type { siteOrigins } from '@fansite/shared/site-env'

import type { ChangeEmailMail } from './change-email'
import type { LogInMail } from './log-in'
import type { SignUpMail } from './sign-up'

import { email as editorsEmail } from '../contact'
import { siteEnvironment } from '../env'
import { frameMail, sendMail } from '../mail'
import { mailsPerQuarter } from './log-in'
import { signUpsPerHour } from './sign-up'
import { supporterKind } from './supporter-login'

type Environment = keyof typeof siteOrigins

const minutes = supporterKind.linkLifetime / 60_000

/** The mail to the new address, with the link and the code to confirm it. */
export function changeEmailMail({ code, url }: Pick<ChangeEmailMail, 'code' | 'url'>, environment: Environment) {
  return linkMail(
    {
      button: 'Bevestig je e-mailadres',
      code,
      heading: 'Bevestig je nieuwe e-mailadres',
      opening: 'Je wilt dit adres gebruiken voor je account bij Fans',
      plainLink: 'Open deze link om het te bevestigen',
      subject: 'Bevestig je nieuwe e-mailadres bij de sc Heerenveen Fansite',
      url,
    },
    environment,
  )
}

/**
 * The message to the old address after a change. It doesn't name the new address: whoever reads
 * the old one may no longer be the supporter.
 */
export function emailChangedMail(environment: Environment) {
  return frameMail({
    blocks: [
      {
        text: 'Het e-mailadres van je account bij Fans op de sc Heerenveen Fansite is gewijzigd.\nVanaf nu log je in met het nieuwe adres. Dit adres gebruiken we niet meer.',
        type: 'paragraph',
      },
      { text: `Deed je dit niet zelf? Mail dan meteen de redactie: ${editorsEmail}.`, type: 'paragraph' },
    ],
    environment,
    environmentLine: false,
    heading: 'Je e-mailadres is gewijzigd',
    subject: 'Je e-mailadres bij de sc Heerenveen Fansite is gewijzigd',
  })
}

/** The mail with the link and the code to log in. */
export function logInMail({ code, url }: Pick<LogInMail, 'code' | 'url'>, environment: Environment) {
  return linkMail(
    {
      button: 'Inloggen bij Fans',
      code,
      heading: 'Inloggen bij Fans',
      opening: 'Je wilt inloggen bij Fans',
      plainLink: 'Open deze link om in te loggen',
      subject: 'Inloggen bij de sc Heerenveen Fansite',
      url,
    },
    environment,
  )
}

/** The one mail an hour to the editors when the ceiling of sign-ups is reached. */
export async function sendCeilingMail() {
  await sendToEditors('Veel aanmeldingen bij Fans', [
    `Er kwamen dit uur meer dan ${signUpsPerHour} aanmeldingen voor een account bij Fans.`,
    'De site neemt tot het eind van het uur geen nieuwe aanmeldingen aan.',
    'Kijk in het beheer of de nieuwe accounts kloppen.',
  ])
}

/** Mails the link and the code to the new address. */
export async function sendChangeEmailMail(mail: ChangeEmailMail) {
  await sendMail({ ...changeEmailMail(mail, siteEnvironment()), to: mail.to })
}

/** Tells the old address that the address of the account changed. */
export async function sendEmailChangedMail(to: string) {
  await sendMail({ ...emailChangedMail(siteEnvironment()), to })
}

/** Mails the link and the code to log in (see `sendSignUpMail`). */
export async function sendLogInMail(mail: LogInMail) {
  await sendMail({ ...logInMail(mail, siteEnvironment()), to: mail.to })
}

/** The one mail a quarter of an hour to the editors when the ceiling of mails is reached. */
export async function sendMailCeilingMail() {
  await sendToEditors('Veel inlogmails bij Fans', [
    `Supporters vroegen dit kwartier meer dan ${mailsPerQuarter} mails om in te loggen of een account te maken.`,
    'De site stuurt tot het eind van het kwartier geen nieuwe.',
    'Kijk in het logboek of er iets mis is.',
  ])
}

/**
 * Mails the link and the code. Locally, without the settings of a mail server, sendMail writes
 * the mail in the log of `pnpm dev` and sends nothing.
 */
export async function sendSignUpMail(mail: SignUpMail) {
  await sendMail({ ...signUpMail(mail, siteEnvironment()), to: mail.to })
}

/** The mail with the link and the code, for a sign-up or to log in. */
export function signUpMail({ code, kind, url }: Pick<SignUpMail, 'code' | 'kind' | 'url'>, environment: Environment) {
  const signUp = kind === 'sign-up'

  return linkMail(
    {
      button: signUp ? 'Bevestig je account' : 'Inloggen bij Fans',
      code,
      heading: signUp ? 'Bevestig je account bij Fans' : 'Inloggen bij Fans',
      opening: signUp ? 'Je maakt een account bij Fans' : 'Je wilde een account maken bij Fans',
      openingEnd: signUp ? '' : ', maar dit e-mailadres heeft er al een',
      plainLink: signUp ? 'Open deze link om je e-mailadres te bevestigen' : 'Open deze link om in te loggen',
      subject: signUp ? 'Bevestig je account bij de sc Heerenveen Fansite' : 'Inloggen bij de sc Heerenveen Fansite',
      url,
    },
    environment,
  )
}

/** A mail with a button, a code and how long they work. */
function linkMail(
  {
    button,
    code,
    heading,
    opening,
    openingEnd = '',
    plainLink,
    subject,
    url,
  }: {
    button: string
    code: string
    heading: string
    opening: string
    /** What follows the name of the site in plain text, or "Fans" in HTML. */
    openingEnd?: string
    /** What plain text says above the address, where HTML has the button. */
    plainLink: string
    subject: string
    url: string
  },
  environment: Environment,
) {
  return frameMail({
    blocks: [
      {
        plain: `${opening} op de sc Heerenveen Fansite${openingEnd}.`,
        text: `${opening}${openingEnd}. Gebruik de knop of vul de code in.`,
        type: 'paragraph',
      },
      { href: url, plain: plainLink, text: button, type: 'button' },
      {
        plain: 'Of vul deze code in op de pagina waar je nu bent:',
        text: 'Code voor de pagina waar je nu bent:',
        type: 'paragraph',
      },
      { code, type: 'code' },
      { text: `De link en de code werken ${minutes} minuten en één keer.`, type: 'paragraph' },
      {
        lead: 'Vroeg je hier niet zelf om?',
        text: 'Dan hoef je niets te doen. Zonder de link of de code komt niemand in je account.',
        type: 'paragraph',
      },
      { href: url, type: 'address' },
    ],
    environment,
    environmentLine: false,
    heading,
    subject,
  })
}

/** A short mail to the editors about a ceiling. */
async function sendToEditors(subject: string, sentences: string[]) {
  await sendMail({
    ...frameMail({
      blocks: [{ text: sentences.join('\n'), type: 'paragraph' }],
      environment: siteEnvironment(),
      environmentLine: false,
      subject,
    }),
    to: editorsEmail,
  })
}
