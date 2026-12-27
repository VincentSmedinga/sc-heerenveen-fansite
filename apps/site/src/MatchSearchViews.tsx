import type { SearchableMatch } from '@fansite/db/match-search'

import { seasonOf } from '@fansite/db/season'
import {
  Button,
  CardLink,
  CheckboxGroup,
  Chip,
  ChipList,
  Disclosure,
  DotLine,
  Field,
  FieldGroup,
  FilterList,
  Form,
  Heading,
  Input,
  Link,
  List,
  OnThisDay,
  OutcomeLine,
  Page,
  Pagination,
  QuestionCard,
  Select,
  Strong,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { OnThisDay as OnThisDayCard, Question } from './match-search-start'
import type { ReportAddresses } from './report-data'

import { matchKey } from './all-time-players'
import {
  clubsOf,
  facetValuesOf,
  type Filters,
  matchCount,
  matchSearchPath,
  maxSearchGoals,
  searchHref,
  type SearchView,
  tallyLine,
} from './match-search'
import { MatchLegend, MatchLine } from './MatchViews'
import { opponentsPath } from './opponents'
import { matchesPath } from './season-page'
import { seasonAddress } from './seasons'

/** The id of the form. */
const formId = 'wedstrijden-zoeken'

/** The id of the heading with the number of matches, where a search ends up. */
export const searchResultsId = 'resultaten'

/**
 * The filters of the search as a form: one plain `GET` form, so every choice is in the address
 * and the page works without JavaScript. The filters are one list of rows that open and close.
 * A closed row says what is chosen. Tegenstander and Seizoenen are open when the page loads,
 * with or without a search, and so is a row with an error. A value that gives no match is not
 * in the list, unless it is chosen; every value has the number of matches you get by adding it.
 */
export function MatchSearchFilters({
  allClubs,
  allReferees,
  filters,
  refereesMissing,
  seasons,
  view,
}: {
  allClubs: number
  allReferees: number
  filters: Filters
  /** Of how many matches we don't know the referee (see `missingData`). */
  refereesMissing?: string | undefined
  seasons: readonly string[]
  view: SearchView
}) {
  const values = facetValuesOf(filters, view, seasons)

  return (
    <Form action={`${matchSearchPath}#${searchResultsId}`} aria-label="Wedstrijden zoeken" id={formId} method="get">
      <FilterList>
        <Disclosure open summary="Tegenstander" value={values.club}>
          <Field
            hideOptional
            hint={`${formatNumber(allClubs)} clubs, op naam. Typ de eerste letters om te springen.`}
            id="tegenstander"
            label="Tegenstander"
            required={false}
          >
            <Select defaultValue={filters.club ?? ''} name="tegen">
              <Select.Option value="">Elke club</Select.Option>
              {view.clubs.map((club) => (
                <Select.Option
                  key={club.slug}
                  value={club.slug}
                >{`${club.name} (${formatNumber(club.count)})`}</Select.Option>
              ))}
            </Select>
          </Field>
        </Disclosure>
        <Disclosure summary="Land van de tegenstander" value={values.country}>
          <Field
            hideOptional
            hint="Alleen landen waartegen we speelden. Een club zonder bekend land telt niet mee."
            id="land"
            label="Land van de tegenstander"
            required={false}
          >
            <Select defaultValue={filters.country ?? ''} name="land">
              <Select.Option value="">Elk land</Select.Option>
              {view.countries.map((country) => (
                <Select.Option
                  key={country.code}
                  value={country.code}
                >{`${country.name} (${formatNumber(country.count)})`}</Select.Option>
              ))}
            </Select>
          </Field>
        </Disclosure>
        <Disclosure summary="Scheidsrechter" value={values.referee}>
          <Field
            hideOptional
            hint={`${formatNumber(allReferees)} scheidsrechters, op achternaam. Typ de eerste letters om te springen.${refereesMissing === undefined ? '' : ` ${refereesMissing}`}`}
            id="scheidsrechter"
            label="Scheidsrechter"
            required={false}
          >
            <Select defaultValue={filters.referee ?? ''} name="scheidsrechter">
              <Select.Option value="">Elke scheidsrechter</Select.Option>
              {view.referees.map((referee) => (
                <Select.Option
                  key={referee.name}
                  value={referee.name}
                >{`${referee.name} (${formatNumber(referee.count)})`}</Select.Option>
              ))}
            </Select>
          </Field>
        </Disclosure>
        <Disclosure open summary="Seizoenen" value={values.seasons}>
          <FieldGroup legend="Seizoenen" separator="–">
            <Field hideOptional id="van" label="Van" required={false}>
              <Select defaultValue={filters.from ?? seasons[0] ?? ''} name="van">
                {seasons.map((season) => (
                  <Select.Option key={season} value={season}>
                    {season}
                  </Select.Option>
                ))}
              </Select>
            </Field>
            <Field hideOptional id="tot" label="Tot" required={false}>
              <Select defaultValue={filters.to ?? seasons.at(-1) ?? ''} name="tot">
                {seasons.map((season) => (
                  <Select.Option key={season} value={season}>
                    {season}
                  </Select.Option>
                ))}
              </Select>
            </Field>
          </FieldGroup>
        </Disclosure>
        <Disclosure summary="Competitie" value={values.competitions}>
          <CheckboxGroup
            legend="Competitie"
            name="competitie"
            options={view.competitions.map(optionOf)}
            value={filters.competitions}
          />
        </Disclosure>
        <Disclosure summary="Thuis of uit" value={values.venues}>
          <CheckboxGroup legend="Thuis of uit" name="waar" options={view.venues.map(optionOf)} value={filters.venues} />
        </Disclosure>
        <Disclosure summary="Uitslag" value={values.outcomes}>
          <CheckboxGroup
            legend="Uitslag"
            name="uitslag"
            options={view.outcomes.map(optionOf)}
            value={filters.outcomes}
          />
        </Disclosure>
        <Disclosure summary="Strafschoppen" value={values.penalties}>
          <CheckboxGroup
            legend="Strafschoppen"
            name="strafschoppen"
            options={view.penalties.map(optionOf)}
            value={filters.penalties}
          />
        </Disclosure>
        <Disclosure open={filters.scorerError !== undefined} summary="Doelpuntenmaker" value={values.scorer}>
          <Field
            error={filters.scorerError?.message}
            hideOptional
            hint="Een speler die een doelpunt maakte, ook onder zijn oude naam."
            id="doelpuntenmaker"
            label="Doelpuntenmaker"
            required={false}
          >
            <Input
              autoComplete="off"
              autoCorrect="off"
              defaultValue={filters.scorer?.text ?? filters.scorerError?.text ?? ''}
              maxLength={60}
              name="doelpuntenmaker"
              type="search"
            />
          </Field>
        </Disclosure>
        <Disclosure summary="Dag" value={values.days}>
          <CheckboxGroup legend="Dag" name="dag" options={view.days.map(optionOf)} value={filters.days} />
        </Disclosure>
        <Disclosure summary="Exacte uitslag" value={values.score}>
          <FieldGroup legend="Exacte uitslag" separator="–">
            <Field hideOptional id="wij" label="Wij" required={false}>
              <Input
                defaultValue={filters.ours ?? ''}
                inputMode="numeric"
                max={maxSearchGoals}
                min={0}
                name="wij"
                type="number"
                width="narrow"
              />
            </Field>
            <Field hideOptional id="zij" label="Zij" required={false}>
              <Input
                defaultValue={filters.theirs ?? ''}
                inputMode="numeric"
                max={maxSearchGoals}
                min={0}
                name="zij"
                type="number"
                width="narrow"
              />
            </Field>
          </FieldGroup>
        </Disclosure>
      </FilterList>
      {/* What the form has no field for stays in the address on a new search. */}
      {filters.order !== 'nieuwste' && <Input name="volgorde" type="hidden" value={filters.order} />}
      {filters.clubs.map((slug) => (
        <Input key={slug} name="clubs" type="hidden" value={slug} />
      ))}
      {filters.minGoals !== undefined && <Input name="doelpunten" type="hidden" value={filters.minGoals} />}
      {filters.date !== undefined && <Input name="maand" type="hidden" value={filters.date.month} />}
      {filters.date?.day !== undefined && <Input name="op" type="hidden" value={filters.date.day} />}
      <Form.Actions>
        <Button type="submit">Toon wedstrijden</Button>
        <Link href={matchSearchPath}>Wis alles</Link>
      </Form.Actions>
    </Form>
  )
}

const optionOf = ({ count, label, value }: { count: number; label: string; value: string }) => ({ count, label, value })

/**
 * The results of a search: the number, the search as a sentence, a chip for each choice that
 * takes it away, the record in one line, the matches by season and the pages. A search that
 * finds nothing says so and offers each way to leave one choice out.
 */
export function MatchSearchResults({
  filters,
  now,
  reportAddresses,
  view,
}: {
  filters: Filters
  now: Date
  /** By `matchKey`: the season, the competition and the round of a match. */
  reportAddresses: ReportAddresses
  view: SearchView
}) {
  const { result } = view
  const club = view.chips.length > 0 && filters.club !== undefined ? filters.club : undefined
  const clubName = club === undefined ? undefined : view.chips[0]?.label

  return (
    <Page.Cell aria-labelledby={searchResultsId} role="region">
      <Heading id={searchResultsId} level={2}>
        {result.total === 0 ? 'Geen wedstrijden' : matchCount(result.total)}
      </Heading>
      <Text>{view.sentence}</Text>
      {view.chips.length > 0 && (
        <ChipList label="Gekozen filters">
          {view.chips.map((chip) => (
            <Chip href={searchHref(chip.without)} key={chip.label}>
              {chip.label}
            </Chip>
          ))}
        </ChipList>
      )}
      {result.total === 0 ? (
        <>
          <Text>Er is geen wedstrijd die bij al deze keuzes past.</Text>
          {view.relaxed.length > 0 && (
            <>
              <Text>
                <Strong>Laat één keuze weg:</Strong>
              </Text>
              <List role="list">
                {view.relaxed.map((choice) => (
                  <List.Item key={choice.href}>
                    <DotLine
                      parts={[
                        <Link href={choice.href} key="choice">{`Zonder ${choice.label}`}</Link>,
                        matchCount(choice.count),
                      ]}
                    />
                  </List.Item>
                ))}
              </List>
            </>
          )}
        </>
      ) : (
        <>
          <OutcomeLine draws={result.tally.drawn} losses={result.tally.lost} wins={result.tally.won}>
            {tallyLine(result.tally)}
          </OutcomeLine>
          {club !== undefined && clubName !== undefined && (
            <Text>
              <Link href={`${opponentsPath}/${club}`}>{`Alles over ${clubName} bij Tegenstanders`}</Link>
            </Text>
          )}
          {result.seasons.map((group) => (
            <Page.Cell key={group.season ?? 'alle'}>
              {group.season !== undefined && (
                <Heading level={3}>
                  <Link href={seasonAddress(matchesPath, group.season, seasonOf(now))}>
                    <Text as="span" className="hf-visually-hidden">
                      Wedstrijden van{' '}
                    </Text>
                    {group.season}
                  </Link>
                </Heading>
              )}
              <List role="list">
                {group.matches.map((match) => (
                  <List.Item key={match.id}>
                    <MatchLine
                      match={matchOf(match)}
                      now={now}
                      reportHref={reportAddresses.get(matchKey(match.season, match.competition, match.round))}
                      withoutReport={
                        reportAddresses.withoutReport?.has(matchKey(match.season, match.competition, match.round)) ===
                        true
                      }
                    />
                  </List.Item>
                ))}
              </List>
            </Page.Cell>
          ))}
          <MatchLegend matches={result.seasons.flatMap((group) => group.matches.map(matchOf))} />
          {result.pageCount > 1 && (
            <Pagination
              current={result.page}
              label="Paginering van de wedstrijden"
              nextHref={result.page < result.pageCount ? searchHref(filters, { page: result.page + 1 }) : undefined}
              previousHref={result.page > 1 ? searchHref(filters, { page: result.page - 1 }) : undefined}
              total={result.pageCount}
            />
          )}
        </>
      )}
    </Page.Cell>
  )
}

/** The questions a visitor can start with, and the matches of this day in earlier years. */
export function MatchSearchStart({
  onThisDay,
  questions,
}: {
  onThisDay: OnThisDayCard | undefined
  questions: Question[]
}) {
  if (questions.length === 0 && onThisDay === undefined) {
    return <Text>Kies wat je zoekt in de filters.</Text>
  }

  return (
    <>
      {questions.length > 0 && (
        <Page.Cell>
          <Heading level={2}>Begin met een vraag</Heading>
          <QuestionCard.Grid aria-label="Begin met een vraag">
            {questions.map((question) => (
              <QuestionCard
                figure={question.figure}
                href={question.href}
                key={question.href}
                question={question.question}
              >
                {question.note}
              </QuestionCard>
            ))}
          </QuestionCard.Grid>
        </Page.Cell>
      )}
      {onThisDay !== undefined && (
        <OnThisDay intro={onThisDay.intro} matches={onThisDay.matches} title={onThisDay.title}>
          <CardLink href={onThisDay.monthHref}>{onThisDay.monthLabel}</CardLink>
        </OnThisDay>
      )}
    </>
  )
}

/** A match of the search as the line of a list of matches wants it: without goals to show. */
const matchOf = (match: SearchableMatch) => ({ ...match, goals: [] })

/** The number of clubs in the list, for the tip at the field. */
export const clubCountOf = (matches: readonly SearchableMatch[]) => clubsOf(matches).length
