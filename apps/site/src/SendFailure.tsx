import { Card, Heading, Link, Text } from '@fansite/design-system'

import { email } from './contact'

export const failureId = 'mislukt'

/**
 * The failure of a form that is not about one field: the mail did not go, or too many messages
 * came in.
 */
export const SendFailure = ({ failure }: { failure: 'limit' | 'send' }) => (
  <Card aria-labelledby={`${failureId}-kop`} className="hf-screen-only" id={failureId} surface="warm" tabIndex={-1}>
    <Heading id={`${failureId}-kop`} level={2}>
      {failure === 'send' ? 'Het versturen is niet gelukt.' : 'Er komen nu veel berichten binnen.'}
    </Heading>
    <Text>
      {failure === 'send' ? 'Mail ons zelf: ' : 'Probeer het later nog eens, of mail ons zelf: '}
      <Link href={`mailto:${email}`} icon="envelope">
        {email}
      </Link>
    </Text>
  </Card>
)
