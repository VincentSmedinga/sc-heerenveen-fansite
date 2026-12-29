// `import.mjs --check-mail` and `import.mjs --test-mail` (#1981): whether the importer can mail
// an alert, checked with the settings it runs with, and one test mail to show that it arrives.
// The deploys run the check on the host (scripts/check-host-mail.sh), and their logs are
// public. So the output never holds the value of a setting: only the names of settings, fixed
// text and the codes of the mail library and the mail server. Each line starts with
// `mailCheckPrefix`, because that script shows no other line of the host.
import type { Mail } from '@fansite/shared/mail'

import { MailError, sendMail, verifyMail } from '@fansite/shared/mail'
import { readMailCheckEnv } from '@fansite/shared/mail-env'
import { frameMail } from '@fansite/shared/mail-frame'
import { environmentNames } from '@fansite/shared/site-env'

export const mailCheckPrefix = 'Mail check: '

export type MailCheckOptions = {
  env?: Record<string, string | undefined>
  /** How long the login may take, in milliseconds. */
  timeout?: number
  write?: (line: string) => void
}

/** Why the mail server didn't take the login or the mail, from the codes alone. */
export function describeMailError({ code, responseCode }: MailError) {
  const codes = [code ?? 'no code', ...(responseCode === undefined ? [] : [String(responseCode)])].join(', ')

  if (code === 'EAUTH') {
    return `the mail server refused the login (${codes}). Check SMTP_USER and SMTP_PASSWORD.`
  }

  if (code === 'ETIMEDOUT') {
    return `the mail server did not answer in time (${codes}). Check SMTP_HOST and SMTP_PORT.`
  }

  if (code === 'EENVELOPE') {
    return `the mail server or nodemailer refused an address (${codes}). Check ALERT_MAIL_TO and MAIL_FROM.`
  }

  return `there is no working connection to the mail server (${codes}). Check SMTP_HOST and SMTP_PORT.`
}

/** Logs in to the mail server without sending anything. Gives the exit code. */
export async function runCheckMail(options: MailCheckOptions = {}): Promise<number> {
  return check(options, async (env, say) => {
    await verifyMail(env, options.timeout === undefined ? {} : { timeout: options.timeout })
    say('the settings are there and the mail server takes the login. No mail is sent.')
  })
}

/** Sends one test mail to ALERT_MAIL_TO, the way an alert goes. Gives the exit code. */
export async function runTestMail(options: MailCheckOptions = {}): Promise<number> {
  return check(options, async (env, say) => {
    await sendMail(testMail(env), env)
    say('the mail server took the test mail for ALERT_MAIL_TO. Look whether it arrives.')
  })
}

/** Checks the settings, runs the action and turns what goes wrong into lines without values. */
async function check(
  { env = process.env, write = console.log }: MailCheckOptions,
  action: (env: Record<string, string | undefined>, say: (text: string) => void) => Promise<void>,
): Promise<number> {
  const say = (text: string) => {
    for (const line of text.split('\n')) {
      write(`${mailCheckPrefix}${line}`)
    }
  }

  try {
    // Its error names the settings and repeats no value (see `parseEnv`).
    readMailCheckEnv(env)
  } catch (error) {
    say(error instanceof Error ? error.message : 'the settings are wrong.')

    return 1
  }

  try {
    await action(env, say)
  } catch (error) {
    // Any other error could quote a setting, so it is not shown.
    say(error instanceof MailError ? describeMailError(error) : 'the check failed with an unexpected error.')

    return 1
  }

  return 0
}

function testMail(env: Record<string, string | undefined>): Mail {
  const { ALERT_MAIL_TO, SITE_ENV } = readMailCheckEnv(env)
  const environment = environmentNames[SITE_ENV]

  return {
    ...frameMail({
      blocks: [
        {
          text: 'Dit is een proefmelding van de importer.\nKomt zij aan, dan komen ook de meldingen over een import die blijft falen aan.',
          type: 'paragraph',
        },
        { text: 'Je hoeft niets te doen.', type: 'paragraph' },
      ],
      environment: SITE_ENV,
      subject: `[${environment}] Proefmelding van de importer`,
    }),
    to: ALERT_MAIL_TO,
  }
}
