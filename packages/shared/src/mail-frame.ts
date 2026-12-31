// The frame in the house style around a mail: one calm column in HTML, and the same words in
// plain text. A caller gives the subject and the blocks of the body, and spreads the result
// into `sendMail`, with `to` added. Mail programs know little CSS, so the styles are inline,
// the colours are fixed values (mail-frame.test.ts keeps them equal to the design tokens) and
// tables do the layout. Nothing in a mail asks another server for anything.
import type { Mail } from './mail.ts'

import { shieldPng } from './mail-shield.ts'
import { environmentNames, siteOrigins } from './site-env.ts'

/**
 * A part of the body. `plain` is the wording of a part in plain text, where that differs: a
 * mail without a button says where to find the link.
 *
 * - `paragraph` keeps its line breaks. `quiet` makes it lighter, `lead` is a bold first
 *   sentence and `link` follows the text. `bullets` is a list right under it.
 * - `link` shows its text in HTML; in plain text the address follows on a line of its own.
 * - `button` is such a link as a button, for the one thing we ask of a visitor. Put an
 *   `address` block after it: the full address as text, for when the button doesn't work.
 * - `code` is a code to type over, on a line of its own.
 * - `fields` is what a visitor filled in: a label and a value per row.
 * - `list` is a numbered list with a line between the items.
 * - `table` has a head for each column and for the first cell of each row; in plain text a row
 *   is a short block under `name`, which HTML only gives to a screen reader.
 */
export type MailBlock =
  | {
      bullets?: string[]
      lead?: string
      link?: MailLink
      plain?: string
      quiet?: boolean
      text: string
      type: 'paragraph'
    }
  | { code: string; type: 'code' }
  | { columns: string[]; name: string; rows: string[][]; type: 'table' }
  | { href: string; plain?: string; text: string; type: 'button' }
  | { href: string; text: string; type: 'link' }
  | { href: string; type: 'address' }
  | { items: { links: MailLink[]; meta: string; title: string }[]; type: 'list' }
  | { rows: { href?: string | undefined; label: string; value: string }[]; type: 'fields' }
  | { text: string; type: 'heading' }

/** A link inside a part of the body: http or https, and `mailto:` for an address of a form. */
export type MailLink = { href: string; text: string }

/** The colours in light and in dark: the roles of the design tokens with these names. */
export const mailColours = {
  button: { dark: '#8fbbf0', light: '#05326f', token: 'background-button' },
  buttonText: { dark: '#041433', light: '#ffffff', token: 'text-on-button' },
  heading: { dark: '#eff6ff', light: '#04214e', token: 'text-heading' },
  line: { dark: '#07458e', light: '#e3dfd7', token: 'border-default' },
  link: { dark: '#8fbbf0', light: '#07458e', token: 'text-link' },
  page: { dark: '#041433', light: '#faf8f4', token: 'background-page' },
  secondary: { dark: '#bbd7f8', light: '#635e54', token: 'text-secondary' },
  text: { dark: '#faf8f4', light: '#211e18', token: 'text-default' },
} as const

/** The space tokens, in pixels. */
export const mailSpace = { l: 24, m: 16, s: 8, xs: 4 } as const

/**
 * The sizes of the letters in pixels, after the type tokens: `body`, `name` (the headline),
 * `small` (meta) and `table` (heading 4). `title` lies in the range of heading 2, `code` in
 * that of heading 1.
 */
export const mailSizes = { body: 16, code: 28, name: 18, small: 14, table: 15, title: 21 } as const

const font = "system-ui, -apple-system, 'Segoe UI', sans-serif"
const shieldId = 'schild@fansite'

const { l, m, s, xs } = mailSpace
const light = <Name extends keyof typeof mailColours>(name: Name) => mailColours[name].light

/** The dark colours of a button, only in a mail that has one. */
const darkButtonStyle = [
  `.m-button { background-color: ${mailColours.button.dark} !important; }`,
  `.m-button-text { color: ${mailColours.buttonText.dark} !important; }`,
].join('\n')

/** The dark colours, for a mail program that has a dark view and keeps the style block. */
const darkStyle = (() => {
  const dark = (name: keyof typeof mailColours) => mailColours[name].dark

  return [
    `.m-page { background-color: ${dark('page')} !important; }`,
    `.m-text { color: ${dark('text')} !important; }`,
    `.m-heading { color: ${dark('heading')} !important; }`,
    `.m-quiet { color: ${dark('secondary')} !important; }`,
    `.m-link { color: ${dark('link')} !important; }`,
    `.m-line { border-color: ${dark('line')} !important; }`,
  ].join('\n')
})()

const escape = (text: string) => text.replace(/[&<>"']/gu, (sign) => `&#${sign.codePointAt(0)};`)

const lines = (text: string) => escape(text).replaceAll('\n', '<br>')

function anchor(href: string, text: string, style = '') {
  if (!/^(?:https?:\/\/|mailto:)/iu.test(href)) {
    throw new Error('A link in a mail needs an http or https address, or a mailto one')
  }

  return `<a class="m-link" href="${escape(href)}" style="color:${light('link')};${style}">${escape(text)}</a>`
}

const paragraph = (content: string, quiet = false, below: number = m) =>
  `<p class="${quiet ? 'm-quiet' : 'm-text'}" style="margin:0 0 ${below}px;${
    quiet ? `font-size:${mailSizes.small}px;color:${light('secondary')}` : `color:${light('text')}`
  }">${content}</p>`

/** An address of a visitor as a link that can't carry anything but the address. */
export const mailtoOf = (address: string) => `mailto:${encodeURIComponent(address).replace('%40', '@')}`

/**
 * The mail with the frame of the house style: `subject` as it is, `html` and `text` with the
 * blocks between the shield and the signature, and the shield as an inline image. The heading
 * of the HTML is `heading`, or else the subject without the environment in square brackets.
 * Outside production a line says which environment sent the mail, unless `environmentLine` is
 * false.
 */
export function frameMail({
  blocks,
  environment,
  environmentLine = true,
  subject,
  heading = subject.replace(/^\[[^\]]*\]\s*/u, ''),
}: {
  blocks: MailBlock[]
  environment: keyof typeof siteOrigins
  environmentLine?: boolean
  heading?: string
  subject: string
}): Pick<Mail, 'attachments' | 'html' | 'subject' | 'text'> {
  const address = siteOrigins[environment]
  const host = new URL(address).host
  const where = !environmentLine || environment === 'production' ? undefined : environmentNames[environment]

  const text = [
    textOf([
      ...blocks,
      ...(where === undefined ? [] : [{ text: `Omgeving: ${where} (${address}).`, type: 'paragraph' as const }]),
    ]),
    '',
    '--',
    'sc Heerenveen Fansite',
    address,
    '',
  ].join('\n')

  const content = [
    ...blocks.map(htmlOf),
    ...(where === undefined ? [] : [paragraph(`Omgeving: ${where} (${escape(host)}).`, true)]),
  ].join('\n')

  const html = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escape(heading)}</title>
<style>
:root { color-scheme: light dark; }
@media (prefers-color-scheme: dark) {
${blocks.some((block) => block.type === 'button') ? `${darkStyle}\n${darkButtonStyle}` : darkStyle}
}
</style>
</head>
<body class="m-page m-text" style="margin:0;padding:0;background-color:${light('page')};color:${light('text')}">
<table role="presentation" class="m-page" width="100%" cellpadding="0" cellspacing="0" style="background-color:${light('page')}">
<tr><td align="center" style="padding:${l}px ${m}px">
<table role="presentation" class="m-text" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left;font-family:${font};font-size:${mailSizes.body}px;line-height:1.5;color:${light('text')};overflow-wrap:anywhere;word-break:break-word">
<tr><td>
<div class="m-line" style="border-bottom:1px solid ${light('line')};padding-bottom:${s + xs}px;margin-bottom:${l}px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:${s}px;vertical-align:middle"><img src="cid:${shieldId}" width="32" height="32" alt="" style="display:block;border:0"></td>
<td class="m-heading" style="vertical-align:middle;font-size:${mailSizes.name}px;font-weight:700;line-height:1.15;color:${light('heading')}">sc Heerenveen Fansite</td>
</tr></table>
</div>
<h1 class="m-heading" style="margin:0 0 ${m}px;font-size:${mailSizes.title}px;line-height:1.15;font-weight:700;color:${light('heading')}">${escape(heading)}</h1>
${content}
<div class="m-line m-quiet" style="border-top:1px solid ${light('line')};margin-top:${s}px;padding-top:${s + xs}px;font-size:${mailSizes.small}px;color:${light('secondary')}">
<div>sc Heerenveen Fansite</div>
<div>${anchor(address, host)}</div>
</div>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`

  return {
    attachments: [{ cid: shieldId, content: shieldPng, contentType: 'image/png', filename: 'schild.png' }],
    html,
    subject,
    text,
  }
}

function button({ href, text }: Extract<MailBlock, { type: 'button' }>) {
  const link = anchor(
    href,
    text,
    `display:inline-block;padding:${s + xs}px ${l}px;font-weight:700;text-decoration:none`,
  )
    .replace('class="m-link"', 'class="m-button-text"')
    .replace(`color:${light('link')};`, `color:${light('buttonText')};`)

  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 ${m}px"><tr><td class="m-button" style="background-color:${light('button')};border-radius:6px">${link}</td></tr></table>`
}

function fields({ rows }: Extract<MailBlock, { type: 'fields' }>) {
  const cell = `text-align:left;vertical-align:top;padding:${s}px ${s + xs}px ${s}px 0;border-bottom:1px solid ${light('line')}`
  const body = rows
    .map(({ href, label, value }) => {
      const content = href === undefined ? escape(value) : anchor(href, value)

      return `<tr><th class="m-quiet m-line" scope="row" style="${cell};font-weight:400;white-space:nowrap;font-size:${mailSizes.small}px;color:${light('secondary')}">${escape(label)}</th><td class="m-text m-line" style="${cell};overflow-wrap:anywhere">${content}</td></tr>`
    })
    .join('')

  return `<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 ${m}px">${body}</table>`
}

const bullets = (items: string[]) =>
  `<ul class="m-text" style="margin:0 0 ${m}px;padding-left:${l}px;color:${light('text')}">${items
    .map((item) => `<li>${escape(item)}</li>`)
    .join('')}</ul>`

function htmlOf(block: MailBlock): string {
  switch (block.type) {
    case 'address':
      return paragraph(
        `Werkt de knop niet? Open dit adres:<br>${anchor(block.href, block.href, 'overflow-wrap:anywhere')}`,
        true,
      )
    case 'button':
      return button(block)
    case 'code':
      return paragraph(
        `<strong style="font-size:${mailSizes.code}px;letter-spacing:0.08em;font-variant-numeric:tabular-nums">${escape(block.code)}</strong>`,
      )
    case 'fields':
      return fields(block)
    case 'heading':
      return `<h2 class="m-heading" style="margin:${l}px 0 ${xs}px;font-size:${mailSizes.name}px;line-height:1.15;font-weight:700;color:${light('heading')}">${escape(block.text)}</h2>`
    case 'link':
      return paragraph(anchor(block.href, block.text, 'font-weight:700'))
    case 'list':
      return list(block)
    case 'paragraph': {
      const lead = block.lead === undefined ? '' : `<strong>${escape(block.lead)}</strong> `
      const after = block.link === undefined ? '' : ` ${anchor(block.link.href, block.link.text)}`

      const content = `${lead}${lines(block.text)}${after}`

      return block.bullets === undefined
        ? paragraph(content, block.quiet)
        : `${paragraph(content, block.quiet, 0)}${bullets(block.bullets)}`
    }
    case 'table':
      return table(block)
  }
}

function list({ items }: Extract<MailBlock, { type: 'list' }>) {
  const body = items
    .map(({ links, meta, title }) => {
      const anchors = links.map(({ href, text }) => anchor(href, text)).join(' &nbsp;·&nbsp; ')

      return `<li class="m-line" style="padding:${s + xs}px 0;border-bottom:1px solid ${light('line')}"><div style="font-weight:700">${escape(title)}</div><div class="m-quiet" style="font-size:${mailSizes.small}px;color:${light('secondary')}">${escape(meta)}</div><div>${anchors}</div></li>`
    })
    .join('')

  return `<ol style="margin:0 0 ${m}px;padding-left:${l}px">${body}</ol>`
}

function table({ columns, name, rows }: Extract<MailBlock, { type: 'table' }>) {
  const cell = `text-align:left;vertical-align:top;padding:${s}px ${s}px ${s}px 0;border-bottom:`
  const line = (width: number) => `${cell}${width}px solid ${light('line')}`
  const head = columns
    .map(
      (column) =>
        `<th class="m-quiet m-line" scope="col" style="${line(2)};font-size:${mailSizes.small}px;color:${light('secondary')}">${escape(column)}</th>`,
    )
    .join('')
  const body = rows
    .map(([first = '', ...rest]) => {
      const cells = rest.map((value) => `<td class="m-text m-line" style="${line(1)}">${escape(value)}</td>`).join('')

      return `<tr><th class="m-quiet m-line" scope="row" style="${line(1)};font-weight:400;color:${light('secondary')}">${escape(first)}</th>${cells}</tr>`
    })
    .join('')

  return `<table aria-label="${escape(name)}" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 ${m}px;font-size:${mailSizes.table}px"><tr>${head}</tr>${body}</table>`
}

/** The blocks as plain text. A heading sits directly on the block under it. */
function textOf(blocks: MailBlock[]): string {
  const upper = (text: string) => text.toLocaleUpperCase('nl')
  // The address of a button is already under its words.
  const said = blocks.filter((block) => block.type !== 'address')

  return said
    .map((block, at) => {
      const gap = at === said.length - 1 ? '' : block.type === 'heading' ? '\n' : '\n\n'

      switch (block.type) {
        case 'button':
          return `${block.plain ?? block.text}:\n${block.href}${gap}`
        case 'code':
          return block.code + gap
        case 'fields':
          return block.rows.map(({ label, value }) => `${label}: ${value}`).join('\n') + gap
        case 'heading':
          return upper(block.text) + gap
        case 'link':
          return `${block.text}:\n${block.href}${gap}`
        case 'list':
          return (
            block.items
              .map(({ links, meta, title }, index) =>
                [`${index + 1}. ${title}`, meta, ...links.map(({ href, text }) => `${text}: ${href}`)].join('\n'),
              )
              .join('\n\n') + gap
          )
        case 'paragraph': {
          const sentences = block.plain ?? [block.lead, block.text].filter((part) => part !== undefined).join(' ')
          const after = block.link === undefined ? '' : ` ${block.link.text}: ${block.link.href}`

          const items = (block.bullets ?? []).map((item) => `\n• ${item}`).join('')

          return sentences + after + items + gap
        }
        case 'table': {
          const rows = block.rows.map(([first = '', ...rest]) =>
            [first, ...rest.map((value, index) => `${block.columns[index + 1]}: ${value}`)].join('\n'),
          )

          return [upper(block.name), ...rows].join('\n\n') + gap
        }
      }
    })
    .join('')
}
