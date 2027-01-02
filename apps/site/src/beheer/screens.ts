import type { AdminRole } from '@fansite/db/schema'

// The roles are written out here instead of imported from the schema, because the menu is a
// client component and the schema must not go into the browser. `screens.test.ts` keeps them
// the same.

/** Every role: the owner, an editor and an author. */
export const allRoles: readonly AdminRole[] = ['owner', 'editor', 'author']

/** The roles that do the work of the editors (`editorRoles` in the schema). */
export const workRoles: readonly AdminRole[] = ['owner', 'editor']

/** The address of Mijn account, whose link in the menu is the first name of the account. */
export const myAccountHref = '/beheer/mijn-account'

/** A screen of the admin, as the menu lists it. */
export type Screen = {
  /** Other addresses whose pages belong to this screen, besides the ones below its own. */
  also?: readonly string[]
  href: string
  label: string
  roles: readonly AdminRole[]
}

/** A group of screens: an item of the first row of the menu, with a second row of its own. */
export type ScreenGroup = {
  label: string
  screens: readonly Screen[]
}

/** The start of the admin, the first item of the menu and in no group. */
export const overview: Screen = { href: '/beheer', label: 'Overzicht', roles: allRoles }

/**
 * Every other screen of the admin by its group, in the order the menu shows them, with the
 * roles that may see it. A new screen is one line here. The menu is a map and no guard: the
 * page of the screen still calls requireRole() itself.
 */
export const screenGroups: readonly ScreenGroup[] = [
  {
    label: 'Voetbal',
    screens: [
      { href: '/beheer/wedstrijden', label: 'Wedstrijden', roles: workRoles },
      // A person's page is where a player is edited.
      { also: ['/beheer/personen'], href: '/beheer/spelers', label: 'Spelers', roles: workRoles },
      { href: '/beheer/clubs', label: 'Clubs', roles: workRoles },
      { href: '/beheer/stadions', label: 'Stadions', roles: workRoles },
      { href: '/beheer/scheidsrechters', label: 'Scheidsrechters', roles: workRoles },
      // The lists of what is missing are under their subject, but the menu marks Gegevens.
      {
        also: [
          '/beheer/wedstrijden/kwaliteit',
          '/beheer/spelers/kwaliteit',
          '/beheer/stadions/kwaliteit',
          '/beheer/clubs/kwaliteit',
        ],
        href: '/beheer/gegevens',
        label: 'Gegevens',
        roles: workRoles,
      },
    ],
  },
  {
    label: 'Redactie',
    screens: [
      { href: '/beheer/artikelen', label: 'Artikelen', roles: allRoles },
      { href: '/beheer/berichten', label: 'Berichten', roles: workRoles },
      { href: '/beheer/fantest', label: 'Fankwis', roles: allRoles },
      { href: '/beheer/lezerspost', label: 'Lezerspost', roles: workRoles },
    ],
  },
  {
    label: 'Fans',
    screens: [
      { href: '/beheer/tribune', label: 'Fan ’e tribune', roles: workRoles },
      { href: '/beheer/supporters', label: 'Fanaccounts', roles: workRoles },
    ],
  },
  {
    label: 'Site',
    screens: [
      { href: '/beheer/stand', label: 'Stand', roles: ['owner'] },
      { href: '/beheer/bezoek', label: 'Bezoek', roles: ['owner'] },
      { href: '/beheer/thema', label: 'Thema', roles: ['owner'] },
    ],
  },
  {
    label: 'Account',
    screens: [
      { href: myAccountHref, label: 'Mijn account', roles: allRoles },
      { href: '/beheer/accounts', label: 'Accounts', roles: ['owner'] },
    ],
  },
]

/** Every screen of the admin, the start first. */
export const screens: readonly Screen[] = [overview, ...screenGroups.flatMap((group) => group.screens)]

/** A link of the menu. */
export type MenuItem = {
  /** `true` for the page itself, `'section'` for the group the page is in. */
  current: 'section' | boolean
  href: string
  label: string
}

/**
 * The screen a path belongs to, as its href: the screen itself and every page below it, such
 * as `/beheer/artikelen/12`, and the addresses in its `also`. The overview is the start page
 * alone, because every address of the admin starts with it. A path that is no screen's has
 * none.
 */
export function currentScreen(pathname: string): string | undefined {
  const matches = screens.flatMap(({ also = [], href }) =>
    (href === overview.href ? [] : [href, ...also])
      .filter((address) => isAtOrBelow(pathname, address))
      .map((address) => ({ address, href })),
  )

  if (pathname === overview.href) {
    return overview.href
  }

  return matches.toSorted((a, b) => b.address.length - a.address.length)[0]?.href
}

/**
 * Whether a path is one of the login pages, where nobody is logged in and so the menu has no
 * place. It is the address of `loginPath` (src/beheer/require-role.ts), written out because
 * that file can't go into the browser.
 */
export function isLoginPage(pathname: string): boolean {
  return isAtOrBelow(pathname, '/beheer/inloggen')
}

/**
 * The menu of a role on a path. The first row has Overzicht and a link for each group, which
 * opens the group's first page. The second row has the pages of the group the path is in. It
 * is there when that group has more than one page for the role; with one page, the group's
 * link is the page itself. An author has no groups but one row with his screens. The link to
 * Mijn account has the first name of the account after it.
 */
export function menuFor(
  role: AdminRole,
  pathname: string,
  firstName: string,
): { first: MenuItem[]; second?: { items: MenuItem[]; label: string } } {
  const current = currentScreen(pathname)
  const item = ({ href, label }: Screen): MenuItem => ({
    current: href === current,
    href,
    label: href === myAccountHref && firstName !== '' ? `${label} (${firstName})` : label,
  })
  const groups = screenGroups
    .map((group) => ({ ...group, screens: group.screens.filter((screen) => screen.roles.includes(role)) }))
    .filter((group) => group.screens.length > 0)

  if (role === 'author') {
    return { first: [overview, ...groups.flatMap((group) => group.screens)].map(item) }
  }

  const here = groups.find((group) => group.screens.some((screen) => screen.href === current))
  const groupItem = (group: ScreenGroup): MenuItem => ({
    current: group === here ? (group.screens.length === 1 ? true : 'section') : false,
    href: group.screens[0]!.href,
    label: group.label,
  })

  return {
    first: [item(overview), ...groups.map(groupItem)],
    ...(here && here.screens.length > 1 ? { second: { items: here.screens.map(item), label: here.label } } : {}),
  }
}

function isAtOrBelow(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}
