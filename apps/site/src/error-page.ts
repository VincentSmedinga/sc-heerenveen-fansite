import { colourOf } from './header-colour.ts'

/** The light and the dark hex value of a colour role of the design system. */
export type RoleColour = { dark: string; light: string }

/**
 * The light and the dark hex value of a colour role such as `--hf-colour-text-link`, read from
 * the CSS of the colour tokens. A role is a `light-dark()` of two scale colours, or one scale
 * colour for both themes, and each scale colour is a hex value in the same file.
 */
export function roleColourOf(css: string, role: string): RoleColour {
  const both = css.match(
    new RegExp(`${role}:\\s*light-dark\\(\\s*var\\((--[\\w-]+)\\)\\s*,\\s*var\\((--[\\w-]+)\\)\\s*\\)\\s*;`),
  )

  if (both !== null) {
    return { dark: colourOf(css, both[2]!), light: colourOf(css, both[1]!) }
  }

  const one = css.match(new RegExp(`${role}:\\s*var\\((--[\\w-]+)\\)\\s*;`))

  if (one === null) {
    throw new Error(`The CSS has no ${role} made of light-dark() and two scale colours, or of one scale colour.`)
  }

  const colour = colourOf(css, one[1]!)

  return { dark: colour, light: colour }
}

/**
 * The colours of the page, by the name of their custom property in it, and the role they come
 * from.
 */
const roles = {
  focus: '--hf-colour-focus',
  header: '--hf-colour-background-header',
  heading: '--hf-colour-text-heading',
  link: '--hf-colour-text-link',
  'link-hover': '--hf-colour-text-link-hover',
  'on-header': '--hf-colour-text-on-header',
  page: '--hf-colour-background-page',
  text: '--hf-colour-text-default',
}

/**
 * The page `storing.html`, which the web server shows when the app of the site doesn't answer
 * (see docs/acceptatieomgeving.md). It stands on its own, because the app and everything it
 * serves may be gone: the CSS, the logo and the script of the theme are in it, it loads no
 * other file and uses the font of the system. The colours are the roles of the design system,
 * as hex values, and they follow the system or the choice of the theme switch, which the script
 * of `public/theme.js` puts on the html element, as on every page of the site. The layout
 * follows the page of the design system: the dark blue bar of the header with the logo, and the
 * text under it in the column of the page. The wordmark is in the font of the system, which is
 * wider than the Truculenta of the site: where its longest word doesn't fit beside the shield,
 * it goes under it, and a word breaks only where it is wider than the screen, so the page never
 * scrolls sideways at 320 pixels with 200% text. scripts/make-error-pages.js writes it into
 * public, and error-page.test.ts checks that the file there is what this function makes.
 */
export function errorPageOf(sources: PageSources) {
  return pageOf(sources, {
    content: `<div>
        <h1>De site doet het even niet</h1>
        <p>Dat ligt aan ons, niet aan jou. Probeer het over een paar minuten opnieuw. Lukt het dan nog niet, meld het dan op <a href="https://forum.heerenveen.org">het forum</a>.</p>
        <p><a href="">Probeer het opnieuw</a></p>
      </div>`,
    title: 'De site doet het even niet',
  })
}

/** The title of `offline.html` when the browser says it has no network. */
export const offlineTitle = 'Je bent offline'

/** The title of `offline.html` otherwise, and without JavaScript. */
export const unreachableTitle = 'De site is nu niet bereikbaar'

/** The text of `offline.html` when the browser says it has no network. */
export const offlineText =
  'Je apparaat heeft nu geen verbinding met internet. Zodra die er weer is, laadt de pagina vanzelf.'

/** The text of `offline.html` otherwise, and without JavaScript. */
export const unreachableText =
  'Misschien ligt het aan je verbinding, bijvoorbeeld wifi zonder internet. Of de site is even helemaal weg. Probeer het over een paar minuten opnieuw.'

/** What a page is made of: the colour tokens and the logo of the design system, theme.js. */
export type PageSources = { colourCss: string; logoSvg: string; themeScript: string }

/**
 * The page `offline.html`, which the service worker `public/sw.js` keeps and shows when opening
 * a page gets no answer at all (#1928). It is made the same way as `storing.html`, and stands
 * on its own for the same reason: the worker keeps this one file and nothing else. It has two
 * texts. When the browser says it has no network, the visitor is offline, and the page loads
 * itself again as soon as the browser has one (the event `online`). When the browser does have
 * a network, we can't tell whether its connection or the whole host is down, so the text names
 * both; that is the text in the HTML, so it is there without JavaScript too. The script right
 * after the text swaps it while the page is read, before the first paint, so a screen reader
 * never hears the other one. The worker shows the page under the address the visitor opened, so
 * "Probeer het opnieuw" and the reload open that address.
 */
export function offlinePageOf(sources: PageSources) {
  return pageOf(sources, {
    content: `<div>
        <h1>${unreachableTitle}</h1>
        <p>${unreachableText}</p>
        <p><a href="">Probeer het opnieuw</a></p>
      </div>
      <script>
        if (!navigator.onLine) {
          document.title = '${offlineTitle} – sc Heerenveen Fansite'
          document.querySelector('h1').textContent = '${offlineTitle}'
          document.querySelector('main p').textContent = '${offlineText}'
          addEventListener('online', () => location.reload())
        }
      </script>`,
    title: unreachableTitle,
  })
}

/** The custom properties of one theme, one per line. */
function coloursFor(colours: Record<string, RoleColour>, theme: keyof RoleColour, indent: string) {
  return Object.entries(colours)
    .map(([name, colour]) => `${indent}--${name}: ${colour[theme]};`)
    .join('\n')
}

/**
 * The logo of the design system for inside the page: without its comment and its title, and
 * hidden from a screen reader, because the logo as a whole has the name of the site.
 */
function markOf(logoSvg: string) {
  const viewBox = logoSvg.match(/<svg [^>]*viewBox="([^"]+)"/)?.[1]

  if (viewBox === undefined) {
    throw new Error('The logo has no svg element with a viewBox.')
  }

  return logoSvg
    .replace(/<svg [^>]*>/, `<svg aria-hidden="true" class="mark" focusable="false" viewBox="${viewBox}">`)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .join('')
}

/**
 * A page that stands on its own, with the header of the site, the colours of the theme and the
 * script of the theme switch. `content` is what the main holds.
 */
function pageOf(
  { colourCss, logoSvg, themeScript }: PageSources,
  { content, title }: { content: string; title: string },
) {
  const colours = Object.fromEntries(Object.entries(roles).map(([name, role]) => [name, roleColourOf(colourCss, role)]))
  // The script without the comment at its top, which is about the file in public.
  const script = themeScript.replace(/^(?:\/\/.*\n)+/, '').trim()

  return `<!doctype html>
<!-- Made by \`pnpm --filter site error-pages\` (apps/site/src/error-page.ts). Don't change it by hand. -->
<html lang="nl">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="robots" content="noindex">
    <title>${title} – sc Heerenveen Fansite</title>
    <script>
${script}
    </script>
    <style>
      :root {
        color-scheme: light;
${coloursFor(colours, 'light', '        ')}
      }

      @media (prefers-color-scheme: dark) {
        :root:not([data-theme='light']) {
          color-scheme: dark;
${coloursFor(colours, 'dark', '          ')}
        }
      }

      :root[data-theme='dark'] {
        color-scheme: dark;
${coloursFor(colours, 'dark', '        ')}
      }

      html {
        --inset: max(1rem, calc((100% - 64rem) / 2));
        --wordmark: clamp(1.125rem, 6.667vw - 0.375rem, 2.25rem);
        --mark: calc(var(--wordmark) * 1.55);

        background-color: var(--page);
        color: var(--text);
        font-family: system-ui, sans-serif;
        line-height: 1.5;
        -webkit-text-size-adjust: 100%;
        text-size-adjust: 100%;
      }

      body {
        display: flex;
        flex-direction: column;
        margin: 0;
        min-block-size: 100dvh;
      }

      header {
        background-color: var(--header);
        color: var(--on-header);
        padding-block: max(1rem, env(safe-area-inset-top, 0px)) 1rem;
        padding-inline: max(var(--inset), env(safe-area-inset-left, 0px)) max(var(--inset), env(safe-area-inset-right, 0px));
      }

      .logo {
        align-items: center;
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
      }

      @media (width >= 74rem) {
        .logo {
          margin-inline-start: calc(-1 * (var(--mark) + 0.5rem));
        }
      }

      .mark {
        block-size: var(--mark);
        flex: none;
        inline-size: var(--mark);
      }

      .wordmark {
        flex: 1 1 0;
        font-size: var(--wordmark);
        font-stretch: 125%;
        font-weight: 900;
        letter-spacing: 0.02em;
        line-height: 1;
        min-inline-size: min(100%, calc(var(--wordmark) * 9));
        overflow-wrap: break-word;
        text-transform: uppercase;
      }

      main {
        box-sizing: border-box;
        display: grid;
        flex: 1 0 auto;
        grid-template-columns: minmax(0, 38rem);
        justify-content: center;
        padding-block: 2rem 4rem;
        padding-inline: max(var(--inset), env(safe-area-inset-left, 0px)) max(var(--inset), env(safe-area-inset-right, 0px));
      }

      @media (width >= 52rem) {
        main {
          justify-content: start;
        }
      }

      h1 {
        color: var(--heading);
        font-size: clamp(1.5rem, 1.402rem + 0.435vw, 1.75rem);
        font-stretch: 125%;
        font-weight: 700;
        line-height: 1.15;
        margin: 0 0 1rem;
        overflow-wrap: anywhere;
        text-transform: uppercase;
      }

      /* As the headings of the site (heading.css): a hyphen on a phone with larger text. */
      @media (width < 20em) {
        h1 {
          hyphens: auto;

          @supports (hyphenate-limit-chars: 6 3 3) {
            hyphenate-limit-chars: 6 3 3;
          }
        }
      }

      p {
        margin: 0 0 1rem;
      }

      a {
        color: var(--link);
        text-decoration-thickness: 0.0625em;
        text-underline-offset: 0.15em;
      }

      a:hover {
        color: var(--link-hover);
        text-decoration-thickness: 1.5px;
      }

      a:focus-visible {
        outline: 0.1875rem solid var(--focus);
        outline-offset: 0.125rem;
        text-decoration-thickness: 1.5px;
      }
    </style>
  </head>
  <body>
    <header>
      <span aria-label="sc Heerenveen Fansite" class="logo" role="img">${markOf(logoSvg)}<span class="wordmark">sc Heerenveen Fansite</span></span>
    </header>
    <main>
      ${content}
    </main>
  </body>
</html>
`
}
