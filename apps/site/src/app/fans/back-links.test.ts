import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// Every page of Fans has one kind of link back, or knows why not (#2328). The files are found
// by looking in the folder, so a new page fails here until it has said which of the two it is.

const root = path.join(import.meta.dirname)

const pagesIn = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? pagesIn(path.join(directory, entry.name))
      : entry.name === 'page.tsx'
        ? [path.relative(root, path.join(directory, entry.name))]
        : [],
  )

/** The page, where its link goes (as written in the code) and the name it says. */
const withLink: Record<string, { href: string; label: string }> = {
  'aanmelden/page.tsx': { href: 'fansPath', label: 'Fans' },
  'aanmelden/verstuurd/page.tsx': { href: 'signUpPaths.form', label: 'Account maken' },
  'fan-e-tribune/page.tsx': { href: 'fansPath', label: 'Fans' },
  'fankwis/[maand]/page.tsx': { href: 'fantestPath', label: 'Fankwis' },
  'fankwis/page.tsx': { href: 'fansPath', label: 'Fans' },
  'fjouwer/eerdere-wedstrijden/page.tsx': { href: '`${fansPath}/fjouwer`', label: 'Fjouwer' },
  'fjouwer/page.tsx': { href: 'fansPath', label: 'Fans' },
  'fjouwer/stand/page.tsx': { href: '`${fansPath}/fjouwer`', label: 'Fjouwer' },
  'foarsizzing/je-voorspellingen/page.tsx': { href: 'predictionPath', label: 'Foarsizzing' },
  'foarsizzing/page.tsx': { href: 'fansPath', label: 'Fans' },
  'foarsizzing/stand/page.tsx': { href: '`${fansPath}/foarsizzing`', label: 'Foarsizzing' },
  'inloggen/page.tsx': { href: 'fansPath', label: 'Fans' },
  'inloggen/verstuurd/page.tsx': { href: 'form', label: 'Inloggen' },
  'mijn-account/e-mailadres/page.tsx': { href: 'signUpPaths.account', label: 'Mijn account' },
  'mijn-account/e-mailadres/verstuurd/page.tsx': { href: 'changeEmailPaths.form', label: 'E-mailadres wijzigen' },
  'mijn-account/gegevens/page.tsx': { href: 'signUpPaths.account', label: 'Mijn account' },
  'mijn-account/opheffen/page.tsx': { href: 'signUpPaths.account', label: 'Mijn account' },
  'mijn-account/page.tsx': { href: 'fansPath', label: 'Fans' },
  'mijn-account/schermnaam/page.tsx': { href: 'signUpPaths.account', label: 'Mijn account' },
  'utblinker/page.tsx': { href: 'fansPath', label: 'Fans' },
  'utblinker/van-het-jaar/page.tsx': { href: '`${fansPath}/utblinker`', label: 'Útblinker' },
}

/** The pages that give the link to a shared page: the rules and the story of a fan. */
const throughSharedPage: Record<string, string> = {
  'fan-e-tribune/spelers/[speler]/page.tsx': 'back:',
  'fan-e-tribune/spelregels/page.tsx': "back={{ href: tribunePath, label: 'Fan ’e tribune' }}",
  'fan-e-tribune/wedstrijden/[seizoen]/[wedstrijd]/page.tsx': "label: 'Wedstrijd'",
  'fjouwer/spelregels/page.tsx': "label: 'Fjouwer'",
  'foarsizzing/spelregels/page.tsx': "label: 'Foarsizzing'",
  'utblinker/spelregels/page.tsx': "label: 'Útblinker'",
}

/** The pages without a link back, each with its reason. */
const withoutLink: Record<string, string> = {
  'aanmelden/bevestigen/page.tsx': 'offers a new link already',
  'geblokkeerd/page.tsx': 'an end page',
  'herinnering/uitzetten/page.tsx': 'an end page',
  'inloggen/bevestigen/page.tsx': 'offers a new link already',
  'mijn-account/e-mailadres/bevestigen/page.tsx': 'offers a new link already',
  'mijn-account/opgeheven/page.tsx': 'an end page',
  'mijn-account/opheffen/zeker/page.tsx': 'has "Nee, terug" in a strip',
  'page.tsx': 'Fans itself is the page the others go back to',
}

const read = (page: string) => readFileSync(path.join(root, page), 'utf8')
const flat = (source: string) => source.replaceAll(/\s+/g, ' ')

describe('the link back on the pages of Fans', () => {
  const pages = pagesIn(root).sort()

  it('is decided for every page', () => {
    const decided = [...Object.keys(withLink), ...Object.keys(throughSharedPage), ...Object.keys(withoutLink)].sort()

    expect(pages).toEqual(decided)
  })

  it.each(Object.entries(withLink))('%s has a link back with only the name of its page', (page, { href, label }) => {
    const source = flat(read(page))

    expect(source).toContain(`<BackLink href={${href}}>${label}</BackLink>`)
    expect(source).not.toContain('arrow-left')
  })

  it.each(Object.entries(throughSharedPage))('%s gives the link back to its shared page', (page, text) => {
    expect(flat(read(page))).toContain(text)
  })

  it.each(Object.keys(withoutLink))('%s has no link back', (page) => {
    const source = read(page)

    expect(source).not.toContain('<BackLink')
    expect(source).not.toContain('<RulesPage')
  })

  it('has no link back in the words "Terug naar"', () => {
    for (const page of pages) {
      expect(read(page), page).not.toContain('Terug naar')
    }
  })
})
