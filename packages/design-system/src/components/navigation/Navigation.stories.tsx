import { expect, userEvent, waitFor } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import {
  exampleFooterMenu,
  exampleLongMenu,
  type ExampleLongMenuPage,
  exampleMenu,
  exampleMenuAt,
  exampleMenuWithSubpages,
} from '../../docs/ExamplePage'
import { Page } from '../page/Page'
import { Navigation } from './Navigation'
import { NavigationBar, type NavigationBarSubitem } from './NavigationBar'

const meta = preview.meta({
  args: { items: exampleMenu, label: 'Hoofdmenu' },
  argTypes: {
    appearance: {
      control: 'radio',
      description:
        'Een gewone rij links, of het hoofdmenu van de site in de header. Alleen het hoofdmenu toont subpagina’s.',
      options: ['default', 'header'],
    },
    items: {
      description:
        'De links. Elk item heeft een `href` en een `label`, en eventueel `current`, `external` en `subitems`.',
    },
    label: {
      control: 'text',
      description:
        'De naam voor schermlezers. Heeft een pagina meer dan één navigatie, dan krijgt elke een andere naam.',
    },
    moreLabel: {
      control: 'text',
      description:
        'De tekst van de knop die op een smal scherm de middelste onderdelen van een lang hoofdmenu bevat, zoals "Meer".',
    },
    reveal: {
      control: false,
      description:
        'Alleen het hoofdmenu, met onderdelen die maar voor sommige bezoekers zijn (`restricted`). `null` zolang de browser niet weet wie kijkt: de HTML is dan voor iedereen gelijk, en `data-hf-reveal` op het element `html` toont de onderdelen al bij de eerste weergave. `true` toont ze in een menu dat schuift, `false` laat ze weg.',
    },
    scrolls: {
      control: 'boolean',
      description:
        'Alleen het hoofdmenu: past de rij niet, dan schuift hij opzij in plaats van door te lopen. De balk met subpagina’s komt dan na alle links.',
    },
  },
  component: Navigation,
  parameters: {
    docs: {
      description: {
        component: [
          'Een navigatie: een `nav` met een lijst met links, om van de ene plek van de site naar de andere te gaan. De huidige pagina heeft `aria-current` en is ook zonder kleur te herkennen.',
          'Het hoofdmenu van de site is een `Navigation` met `appearance="header"`, direct na de `Page.Header`. Een onderdeel kan subpagina’s hebben die als balk onder het menu staan, en een lang menu zet op een smal scherm de middelste onderdelen achter een knop.',
          'Een onderdeel van de site dat niet in het menu staat, zoals het beheer, tekent zijn eigen balk met `NavigationBar`. Die balk schuift opzij als hij niet past, houdt zijn plek van pagina tot pagina en schuift alleen om de huidige pagina te tonen. Hij kan een tweede, lichtere regel onder zich hebben (`tone="light"`).',
        ].join('\n'),
      },
      page: ControlsDocsPage,
      source: {
        code: `<Navigation
  items={[
    { current: true, href: '#nieuws', label: 'Nieuws' },
    { external: true, href: '#forum', label: 'Forum' },
  ]}
  label="Hoofdmenu"
/>`,
        language: 'tsx',
        type: 'code',
      },
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Navigatie/Navigation',
})

// The main menu is the top of a page, so it runs from edge to edge of the window.
const fullscreen = { layout: 'fullscreen' } as const

const story = (text: string) => ({ ...fullscreen, docs: { description: { story: text } } })

export const Default = meta.story({
  args: { items: exampleMenu, label: 'Menu in de footer' },
  name: 'Navigatie',
})

export const Header = meta.story({
  args: { appearance: 'header', items: exampleMenuAt('Nieuws'), label: 'Hoofdmenu' },
  name: 'Hoofdmenu',
  parameters: fullscreen,
})

// A pressed link and a link with the focus of the keyboard, to check in light and dark.
export const HeaderPressed = meta.story({
  args: { appearance: 'header', items: exampleLongMenu('Nieuws'), label: 'Hoofdmenu' },
  name: 'Hoofdmenu: ingedrukt en met focus',
  parameters: {
    ...story('Spelers is ingedrukt en Club heeft de focus van het toetsenbord.'),
    pseudo: { active: ['[href="#spelers"]'], focusVisible: ['[href="#club"]'] },
  },
})

export const FooterPressed = meta.story({
  name: 'Menu in de footer: ingedrukt en met focus',
  parameters: {
    ...story('Contact is ingedrukt en Privacy heeft de focus van het toetsenbord.'),
    pseudo: { active: ['[href="#contact"]'], focusVisible: ['[href="#privacy"]'] },
  },
  render: () => (
    <Page.Footer>
      <Navigation items={exampleFooterMenu} label="Over de site" />
    </Page.Footer>
  ),
})

export const Section = meta.story({
  args: { appearance: 'header', items: exampleMenuWithSubpages('Wedstrijden'), label: 'Hoofdmenu' },
  name: 'Onderdeel met subpagina’s',
  parameters: story(
    'De bezoeker is op Wedstrijden zelf. Het onderdeel heeft `aria-current="page"` en de balk met de subpagina’s staat eronder.',
  ),
})

export const Subpage = meta.story({
  args: { appearance: 'header', items: exampleMenuWithSubpages('Uitslagen'), label: 'Hoofdmenu' },
  name: 'Subpagina als huidige',
  parameters: story(
    'De subpagina heeft `aria-current="page"`, en het onderdeel `aria-current="true"` en houdt zijn gewicht en zijn streep.',
  ),
})

export const BarFromCaller = meta.story({
  name: 'Balk van de pagina zelf',
  parameters: story(
    'De pagina tekent de balk zelf met `NavigationBar` en geeft hem als `bar` aan het onderdeel, voor links die iets uit het adres van de pagina meenemen.',
  ),
  render: () => {
    const items = exampleMenuWithSubpages('Uitslagen').map((item) =>
      item.subitems === undefined
        ? item
        : {
            ...item,
            bar: (
              <NavigationBar
                subitems={item.subitems.map((subitem) => ({ ...subitem, href: `${subitem.href}-eredivisie` }))}
              />
            ),
          },
    )

    return <Navigation appearance="header" items={items} label="Hoofdmenu" />
  },
})

export const Scrolls = meta.story({
  args: {
    appearance: 'header',
    items: [
      ...exampleMenuAt('Nieuws').slice(0, -1),
      { href: '#beheer', label: 'Beheer' },
      ...exampleMenuAt('Nieuws').slice(-1),
    ],
    scrolls: true,
  },
  globals: { viewport: { value: 'mobile2' } },
  name: 'Hoofdmenu dat schuift',
  parameters: story(
    'Met `scrolls` blijft het hoofdmenu één regel die opzij schuift als hij niet past, zoals voor wie is ingelogd en ook "Beheer" ziet. Is er ruimte, dan ziet het eruit zoals zonder.',
  ),
})

// The menu of eight items needs the button on a phone, so these two use Storybook's viewport
// setting: on a wide screen the button isn't there.
const longMenu = (current: ExampleLongMenuPage) => ({
  args: {
    appearance: 'header',
    items: exampleLongMenu(current),
    label: 'Hoofdmenu',
    moreLabel: 'Meer',
  } as const,
  globals: { viewport: { value: 'mobile2' } },
  parameters: story(
    'Op een smal scherm staan het eerste onderdeel, de knop en het forum in de rij, en de rest in een lijst onder de knop die de pagina naar beneden duwt. Staat de huidige pagina achter de knop, dan komt hij naar voren in de rij. Past het forum er bij grote tekst niet naast, dan krijgt het een eigen regel.',
  ),
})

export const More = meta.story({
  ...longMenu('Nieuws'),
  name: 'Lang menu met een knop',
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText('Meer'))
  },
})

export const MoreCurrentWithSubpages = meta.story({
  ...longMenu('Uitslagen'),
  name: 'Lang menu: de huidige pagina heeft subpagina’s',
  // The stylesheet shows one copy of the page behind the button: a screen reader meets it once.
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('link', { name: 'Wedstrijden' })).toHaveLength(1)
    await expect(canvas.getAllByRole('link', { name: 'Uitslagen' })).toHaveLength(1)
    await expect(canvas.getAllByRole('link', { current: 'page' })).toHaveLength(1)
    await expect(canvas.getByRole('link', { name: 'Wedstrijden' })).toHaveAttribute('aria-current', 'true')
  },
})

export const MoreEscape = meta.story({
  ...longMenu('Nieuws'),
  name: 'Lang menu: Escape sluit de lijst',
  parameters: story('Escape sluit de open lijst, en de focus staat dan op de knop.'),
  play: async ({ canvas }) => {
    const button = canvas.getByText('Meer').closest('summary')!

    await userEvent.click(button)
    await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'true'))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'false'))
    await expect(button).toHaveFocus()
  },
})

const firstRow = [
  { href: '#overzicht', label: 'Overzicht' },
  { current: 'section' as const, href: '#voetbal', label: 'Voetbal' },
  { href: '#redactie', label: 'Redactie' },
  { href: '#fans', label: 'Fans' },
  { href: '#account', label: 'Account' },
]

const secondRow = [
  { href: '#wedstrijden', label: 'Wedstrijden' },
  { href: '#spelers', label: 'Spelers' },
  { href: '#clubs', label: 'Clubs' },
  { current: true, href: '#stadions', label: 'Stadions' },
  { href: '#scheidsrechters', label: 'Scheidsrechters' },
]

// A function as the action keeps the story on the page; the site passes a server action.
const logOut = () => undefined

// The bar on its own goes under the main menu, so the stories show it there.
const aloneBar = (first: NavigationBarSubitem[], second: NavigationBarSubitem[] | undefined) => () => (
  <>
    <Navigation appearance="header" items={exampleMenuAt('Forum')} label="Hoofdmenu" />
    <NavigationBar end={{ action: logOut, label: 'Uitloggen' }} label="Beheer" subitems={first} />
    {second ? <NavigationBar label="Voetbal" subitems={second} tone="light" /> : null}
  </>
)

export const Alone = meta.story({
  name: 'Losse balk',
  parameters: story(
    'De balk van een onderdeel op zichzelf, onder het hoofdmenu: een `nav` met de naam "Beheer". Een knop zoals Uitloggen staat met `end` achteraan. Wat niet past, bereik je door de regel opzij te schuiven. Het huidige onderdeel staat dan in beeld. Op 320 pixels en smaller loopt de regel door.',
  ),
  render: aloneBar(
    [
      { current: true, href: '#overzicht', label: 'Overzicht' },
      { href: '#artikelen', label: 'Artikelen' },
    ],
    undefined,
  ),
})

export const AloneTwoRows = meta.story({
  name: 'Losse balk: twee regels',
  parameters: story(
    'Een tweede balk met `tone="light"` staat eronder, op een lichter vlak, met de pagina’s van het onderdeel dat in de eerste balk huidig is (`current: \'section\'`). Elke balk is een `nav` met een eigen naam.',
  ),
  render: aloneBar(firstRow, secondRow),
})

export const BarPressed = meta.story({
  name: 'Balk met subpagina’s: ingedrukt en met focus',
  parameters: {
    ...story(
      'In de eerste balk is Redactie ingedrukt en heeft Fans de focus. In de lichte balk is Spelers ingedrukt en heeft Clubs de focus.',
    ),
    pseudo: {
      active: ['[href="#redactie"]', '[href="#spelers"]'],
      focusVisible: ['[href="#fans"]', '[href="#clubs"]'],
    },
  },
  render: aloneBar(firstRow, secondRow),
})
