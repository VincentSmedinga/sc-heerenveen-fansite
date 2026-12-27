import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { PlayerMilestones } from './player-milestones'
import type { CareerMatch } from './player-seasons'

import { PlayerMilestonesCard } from './PlayerMilestonesCard'
import { withoutIcons } from './without-icons'

const match: CareerMatch = {
  competition: 'Eredivisie',
  goalsAgainst: 0,
  goalsFor: 3,
  home: false,
  id: 1,
  matchDate: '1998-08-22',
  neutral: false,
  opponent: 'Testclub',
  round: '1',
  season: '1998/99',
}

const milestones: PlayerMilestones = {
  note: 'Zijn laatste wedstrijd weten we niet: van 1999/00 hebben we niet alle opstellingen.',
  rows: [
    { match, term: 'Debuut' },
    { term: 'Basisdebuut', text: 'Nooit in de basis' },
  ],
  shown: new Set(['first-match']),
}

const render = (found: PlayerMilestones, href?: string) =>
  withoutIcons(renderToStaticMarkup(<PlayerMilestonesCard matchHref={() => href} milestones={found} />))

describe('the card Mijlpalen', () => {
  it('has a named card with a term and a value for each row, and the note under them', () => {
    const html = render(milestones, '/wedstrijden/1998-99/wedstrijd-1')

    expect(html).toMatch(/<h2[^>]*id="mijlpalen"[^>]*>Mijlpalen<\/h2>/)
    expect(html).toContain(
      '<dd><span class="hf-short-match"><a class="hf-short-match-link" href="/wedstrijden/1998-99/wedstrijd-1">Testclub uit ',
    )
    // The day follows the match, after a dot that stays with it, and doesn't break (#2722).
    expect(html).toMatch(/<\/span>\u00a0<span[^>]*aria-hidden="true"[^>]*>·<\/span>/u)
    expect(html).toMatch(/,<\/span> <time [^>]*style="white-space:nowrap">22 aug 1998<\/time><\/dd>/u)
    expect(html).toContain('<dd>Nooit in de basis</dd>')
    expect(html.indexOf('</dl>')).toBeLessThan(html.indexOf('Zijn laatste wedstrijd weten we niet'))
  })

  it('writes a match without a page as plain text, and no line without a note', () => {
    const html = render({ ...milestones, note: undefined })

    expect(html).toContain('<dd><span class="hf-short-match">Testclub uit ')
    expect(html).not.toContain('<a ')
    expect(html).not.toContain('weten we niet')
  })
})
