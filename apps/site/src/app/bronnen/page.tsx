import type { Metadata } from 'next'

import { Card, Heading, Link, List, Page, Text } from '@fansite/design-system'
import { cache } from 'react'

import { notUnderLicence } from '#src/centenary-book-credit'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import { getMatchSource } from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'
import { logFailedPart } from '#src/part-failure'
import { groupByKind, isYoutubeSource, kindAnchors, websiteOf, youtubeTermsHref } from '#src/register'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { getSources } from '#src/sources'

// Render on each request, so the build never reads the database. getSources caches the list
// itself.
export const dynamic = 'force-dynamic'

/**
 * The sources, or undefined when the register can't give them. A page that throws gets an empty
 * page with a 500 from Next.js, and the text only after JavaScript runs. So this page catches
 * the error and shows the error page itself, in the HTML. `cache` makes the page and its
 * metadata share one call per request.
 */
const loadSources = cache(async () => {
  try {
    return await getSources()
  } catch (error) {
    console.error(`Could not read the sources for /bronnen: ${reasonOf(error)}`)

    return undefined
  }
})

export async function generateMetadata(): Promise<Metadata> {
  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  return (await loadSources()) === undefined
    ? { robots: { index: false }, title: serverErrorTitle }
    : pageMetadata('/bronnen', 'Onze bronnen')
}

export default async function SourcesPage() {
  const sources = await loadSources()

  if (sources === undefined) {
    return <ServerError retryHref="/bronnen" />
  }

  const book = await hasCentenaryBook()
  const groups = groupByKind(sources)
  const areas = pageAreas({ after: ['side'], main: [...groups.map(({ kind }) => kind), 'data'] })

  return (
    <>
      <Page.Main areas={areas}>
        <Page.Cell area="head">
          <Heading level={1}>Onze bronnen</Heading>
          {groups.length === 0 && (
            <Text appearance="intro">
              We hebben nog geen bronnen. Binnenkort lees je hier waar we het nieuws vandaan halen.
            </Text>
          )}
          <FailedPartNotice />
        </Page.Cell>
        {groups.map(({ heading, kind, sources }) => (
          <Page.Cell area={kind} key={kind}>
            <Card aria-labelledby={kindAnchors[kind]}>
              <Heading anchor id={kindAnchors[kind]} level={2}>
                {heading}
              </Heading>
              <List loose>
                {sources.map((source) => (
                  <List.Item key={source.domain}>
                    <Link href={websiteOf(source)} icon="external-link">
                      {source.name}
                    </Link>
                  </List.Item>
                ))}
              </List>
              {sources.some(isYoutubeSource) && (
                <Text>
                  De afleveringen van de Sportcast komen van YouTube. Lees de{' '}
                  <Link href={youtubeTermsHref} icon="external-link">
                    voorwaarden van YouTube
                  </Link>
                  .
                </Text>
              )}
            </Card>
          </Page.Cell>
        ))}
        <Page.Cell area="data">
          <Card aria-labelledby="wedstrijden-en-spelers">
            <Heading anchor id="wedstrijden-en-spelers" level={2}>
              Wedstrijden, standen en spelers
            </Heading>
            <Text>
              Uitslagen, doelpunten, standen en gegevens van spelers komen van Wikipedia, vooral de Nederlandse en soms
              de Engelse. Enkele gegevens van spelers komen van Wikidata (CC0). De artikelen zijn geschreven door
              vrijwilligers, met hun namen in de geschiedenis. We lezen ze hoogstens één keer per uur.
            </Text>
            <Text>
              We namen de gegevens over, ordenden ze en vulden ze aan: met de opstellingen, wissels, kaarten en assists
              van wedstrijden van 1990 tot 2007, en met wat onze redactie zelf invulde of verbeterde. Voor een deel van
              de wedstrijden van 2020/21 tot en met 2025/26 komen de opstellingen, wissels, kaarten en de cijfers van de
              wedstrijd van TheStatsAPI. We tonen ze onder de voorwaarden van TheStatsAPI, en wie ze wil overnemen,
              heeft daar zelf een licentie voor nodig.
            </Text>
            <Text>
              Onze uitslagen, doelpunten en overige gegevens hebben dezelfde licentie als die van Wikipedia:{' '}
              <Link href="https://creativecommons.org/licenses/by-sa/4.0/deed.nl" icon="external-link">
                CC BY-SA 4.0
              </Link>
              . Je mag ze delen en bewerken als je Wikipedia en ons noemt, zegt dat je ze bewerkte en dezelfde licentie
              houdt. {notUnderLicence(book)}
            </Text>
          </Card>
        </Page.Cell>
        <Page.Section area="side" aria-label="Meer over bronnen">
          <Card aria-labelledby="voorstellen" surface="warm">
            <Heading anchor id="voorstellen" level={2}>
              Mis je een bron?
            </Heading>
            <Text>
              Schrijft een medium over sc Heerenveen en staat het hier nog niet? Vertel het ons in{' '}
              <Link href="/contact?onderwerp=bron">het contactformulier</Link>: de naam van de bron, de website, de feed
              of de podcast als die er is, en waarom de bron past.
            </Text>
          </Card>
          <Card aria-labelledby="uitgever" surface="warm">
            <Heading anchor id="uitgever" level={2}>
              Ben je zelf een bron?
            </Heading>
            <Text>
              Heb je een vraag of een verzoek over hoe we jouw medium tonen? Schrijf ons met{' '}
              <Link href="/contact">het contactformulier</Link>.
            </Text>
          </Card>
          <Card aria-labelledby="nieuwsbrief-lc" surface="warm">
            <Heading anchor id="nieuwsbrief-lc" level={2}>
              Abonneer je op de nieuwsbrief van de LC!
            </Heading>
            <Text>
              Misschien vergat Sander de Vries het in Omroep Abe te noemen – dan helpen we graag een handje:{' '}
              <Link href="https://www.lc.nl/sport/nieuwsbrief-sc-heerenveen/157167352.html" icon="external-link">
                schrijf je snel in
              </Link>
              .
            </Text>
          </Card>
        </Page.Section>
      </Page.Main>
    </>
  )
}

/** Whether a match comes from the centenary book; a failed read says no, and is logged. */
async function hasCentenaryBook() {
  try {
    return (await getMatchSource()).book
  } catch (error) {
    logFailedPart(`Could not read the sources of the matches for /bronnen: ${reasonOf(error)}`)

    return false
  }
}
