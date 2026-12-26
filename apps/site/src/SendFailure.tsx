import { Card, Heading, Link, Text } from '@fansite/design-system'

import { email } from './contact'
import { mailtoHref } from './mailto'

export const failureId = 'mislukt'

/**
 * The failure of a form that is not about one field: the mail did not go, or too many messages
 * came in. It is the one place with our address: the link opens the mail that `mail` holds.
 */
export const SendFailure = ({
  failure,
  mail,
}: {
  failure: 'limit' | 'send'
  mail: { subject: string; text: string }
}) => (
  <Card aria-labelledby={`${failureId}-kop`} className="hf-screen-only" id={failureId} surface="warm" tabIndex={-1}>
    <Heading id={`${failureId}-kop`} level={2}>
      {failure === 'send' ? 'Het versturen is niet gelukt.' : 'Er komen nu veel berichten binnen.'}
    </Heading>
    <Text>
      {failure === 'send' ? 'Mail ons zelf: ' : 'Probeer het later nog eens, of mail ons zelf: '}
      <Link href={mailtoHref(mail)} icon="envelope">
        {email}
      </Link>
    </Text>
  </Card>
)
