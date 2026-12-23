import { Card, Heading, Link, List, Strong, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { Fragment } from 'react'

import { type PersonFact, personFactsPath } from '#src/beheer/person-facts'
import {
  ageQualityPath,
  namesQualityPath,
  shirtNumberQualityPath,
  spellingQualityPath,
  unavailablePath,
} from '#src/beheer/person-table'
import { plural } from '#src/beheer/plural'
import { usualSlotsPath } from '#src/beheer/usual-slots'

export type OtherListsProps = {
  /** The links to a person at an age that cannot be. */
  ages: number
  /** The gaps marked as not available. */
  marks: number
  /** The groups of names to check. */
  names: number
  /** The shirt numbers that are missing, and in how many seasons. */
  shirtNumbers: number
  shirtSeasons: number
  /** The names of sources that can be kept as a spelling. */
  spellings: number
  /** The persons without a line and without a country. */
  without: Record<PersonFact, number>
}

/**
 * The other lists of the persons, each with one line that says what waits in it (issue 2415).
 * The links stay when nothing waits.
 */
export function OtherListsCard({
  ages,
  marks,
  names,
  shirtNumbers,
  shirtSeasons,
  spellings,
  without,
}: OtherListsProps) {
  const facts = [
    without.linie > 0 ? `${formatNumber(without.linie)} zonder linie` : null,
    without.land > 0 ? `${formatNumber(without.land)} zonder land` : null,
  ].filter((fact) => fact !== null)
  const groups = [
    {
      heading: 'Aanvullen',
      lists: [
        {
          href: personFactsPath,
          name: 'Linie en land',
          waiting: facts.length === 0 ? 'Iedereen heeft een linie en een land' : facts.join(', '),
        },
        {
          href: shirtNumberQualityPath,
          name: 'Rugnummers die ontbreken',
          waiting:
            shirtNumbers === 0
              ? 'In deze seizoenen ontbreekt geen nummer'
              : `${plural(shirtNumbers, 'nummer ontbreekt', 'nummers ontbreken')} in ${plural(shirtSeasons, 'seizoen', 'seizoenen')}`,
        },
      ],
    },
    {
      heading: 'Nakijken',
      lists: [
        {
          href: ageQualityPath,
          name: 'Leeftijd die niet kan',
          waiting:
            ages === 0
              ? 'Alle leeftijden kunnen kloppen'
              : `${plural(ages, 'koppeling', 'koppelingen')} om na te kijken`,
        },
        {
          href: namesQualityPath,
          name: 'Namen die op elkaar lijken',
          waiting:
            names === 0
              ? 'Niets na te kijken, wel de lijst van Wikipedia'
              : `${plural(names, 'groep namen', 'groepen namen')}, en de lijst van Wikipedia`,
        },
        {
          href: spellingQualityPath,
          name: 'Schrijfwijzen om na te kijken',
          waiting: spellings === 0 ? 'Niets na te kijken' : `${plural(spellings, 'naam', 'namen')} om te bewaren`,
        },
        {
          href: unavailablePath,
          name: 'Niet beschikbaar',
          waiting:
            marks === 0
              ? 'Niets gemarkeerd'
              : `${plural(marks, 'ontbrekend gegeven dat', 'ontbrekende gegevens die')} niemand kan vullen`,
        },
      ],
    },
    {
      heading: 'Bekijken',
      lists: [
        {
          href: usualSlotsPath,
          name: 'Vaste plaatsen in een 4-3-3',
          waiting: 'Waar spelers meestal stonden in hun rij',
        },
      ],
    },
  ]

  return (
    <Card aria-labelledby="andere-lijsten-kop">
      <Heading id="andere-lijsten-kop" level={2}>
        Andere lijsten
      </Heading>
      {groups.map(({ heading, lists }) => (
        <Fragment key={heading}>
          <Heading appearance={4} level={3}>
            {heading}
          </Heading>
          <List lines role="list">
            {lists.map(({ href, name, waiting }) => (
              <List.Item key={href}>
                <Strong>
                  <Link href={href}>{name}</Link>
                </Strong>
                <Text appearance="meta">{waiting}</Text>
              </List.Item>
            ))}
          </List>
        </Fragment>
      ))}
    </Card>
  )
}
