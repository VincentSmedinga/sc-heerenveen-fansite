import { Card, Field, Heading, Input, Link, Text } from '@fansite/design-system'
import { Fragment } from 'react'

import type { PersonErrors, ShirtNumberInput, ShirtSeason } from '#src/beheer/person-fields'

import { playerPath } from '#src/app/beheer/spelers/paths'

/**
 * The card Rugnummers of the form of a person (issue 2401): one line for each season, the
 * newest first, with a field for the number. Each label names the season, and the field sends
 * what it opened with beside it, so only a field the editor changed is saved. A number that
 * belongs to the form of the season is text. Every season has a link to the player in that
 * season (issue 2413), and a number another player in the squad wears too is a warning, which
 * belongs to its field.
 */
export function ShirtNumbersCard({
  errors,
  seasons,
  values,
}: {
  errors: PersonErrors
  seasons: readonly ShirtSeason[]
  values: Record<number, ShirtNumberInput>
}) {
  return (
    <Card aria-labelledby="rugnummers-kop">
      <Heading id="rugnummers-kop" level={2}>
        Rugnummers
      </Heading>
      <Text>Vul per seizoen een getal van 1 tot en met 99 in, of laat het veld leeg.</Text>
      {seasons.map((season) => {
        const id = `rugnummer-${season.id}` as const
        const stored = season.number === null ? '' : String(season.number)
        const { value, was } = values[season.id] ?? { value: stored, was: stored }
        const label = `Rugnummer ${season.season}${season.inSquad ? '' : ' (uit de selectie)'}`
        const warning =
          season.doubles.length === 0
            ? undefined
            : `Let op: ${new Intl.ListFormat('nl').format(season.doubles)} ${season.doubles.length === 1 ? 'draagt' : 'dragen'} in ${season.season} ook nummer ${season.number}.`

        return season.locked === null ? (
          <Fragment key={season.id}>
            <Input name={`${id}-was`} type="hidden" value={was} />
            <Field
              error={errors[id]}
              hideOptional
              {...(warning === undefined ? {} : { hint: warning })}
              id={id}
              label={label}
              required={false}
            >
              <Input
                autoComplete="off"
                defaultValue={value}
                inputMode="numeric"
                key={`${value}-${was}`}
                name={id}
                width="narrow"
              />
            </Field>
            <Text>
              <Link href={playerPath(season.id)}>{`Naar de speler in ${season.season}`}</Link>
            </Text>
          </Fragment>
        ) : (
          <Fragment key={season.id}>
            {/* The list of errors leads here when the number was locked since it opened. */}
            {errors[id] === undefined ? null : (
              <Text className="hf-field-error" id={id} tabIndex={-1}>
                {`Fout: ${errors[id]}`}
              </Text>
            )}
            <Text>
              {`${label}: ${season.number ?? 'geen'}. ${season.locked === 'vorig' ? 'Er is een vorig rugnummer.' : 'Het staat in een opstelling.'} `}
              <Link href={playerPath(season.id)}>{`Rugnummer ${season.season} wijzigen bij het seizoen`}</Link>
            </Text>
            {warning === undefined ? null : <Text appearance="meta">{warning}</Text>}
          </Fragment>
        )
      })}
    </Card>
  )
}
