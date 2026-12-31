import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BookNotice } from './BookNotice'

const render = (dataSource: Parameters<typeof BookNotice>[0]['match']['dataSource']) =>
  renderToStaticMarkup(<BookNotice match={{ dataSource }} />)

describe('the notice of the centenary book in Beheer', () => {
  it('says what the next import of the book sets back, and takes no focus', () => {
    const html = render('jubileumboek')

    // A status that is full when the page loads is read in its place, and has nothing that
    // could take the focus.
    expect(html).toMatch(/^<p class="hf-notice" role="status">.*<\/p>$/)
    expect(html.replace(/<[^>]+>/g, '')).toBe(
      'Uit het jubileumboek. De volgende import van het boek zet de datum, de uitslag, de scheidsrechter, de toeschouwers, de doelpunten en onze opstelling, wissels en kaarten terug. Verbeter een fout daarin in het bestand van het seizoen. Wat het boek niet heeft, zoals een assist of de opstelling van de tegenstander, blijft staan.',
    )
  })

  it.each(['wikipedia', 'oude-fansite', 'redactie'] as const)('is not there for a match of %s', (dataSource) => {
    expect(render(dataSource)).toBe('')
  })
})
