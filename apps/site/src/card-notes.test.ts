import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

/*
 * The line at the foot of a card is a Card.Note (#2949). This reads the sources of the site,
 * follows each <Card> through its conditions and through the components of the site in it, and
 * works out what can stand in it, in order. A card then fails when it can show two such lines,
 * or when it can end, before its links and credits, on a paragraph in Meta written by hand.
 */

/**
 * The small paragraphs that may stand at the end of a card, each with the reason. `text` is how
 * the source of what is in the `<Text>` starts; white space doesn't count.
 */
const exceptions: { file: string; reason: string; text: string }[] = [
  {
    file: 'app/fans/fankwis/page.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{participantsText(participants)}.',
  },
  {
    file: 'app/fans/fankwis/page.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{`Gemiddeld ${averageText(average)}',
  },
  {
    file: 'app/fans/utblinker/SideCards.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{resultLine(winner)}',
  },
  {
    file: 'app/fans/utblinker/RatingForm.tsx',
    reason: 'help with a field of a form',
    text: '{counterText(left, total)}',
  },
  {
    file: 'MatchViews.tsx',
    reason: 'how to read the table above it (#2950 puts it at the top)',
    text: 'Onze doelpunten eerst, de vaakste uitslag bovenaan.',
  },
  {
    file: 'CleanSheetList.tsx',
    reason: 'the legend of signs under the data (#2950 gives it its own block)',
    text: "{legend.join(', ')}",
  },
  {
    file: 'MatchViews.tsx',
    reason: 'the legend of signs under the data (#2950 gives it its own block)',
    text: "{legend.join(', ')}",
  },
  {
    file: 'CleanSheetList.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '<DotLine parts={[sheet.competition, sheet.round]} />',
  },
  {
    file: 'MetaLine.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '<DotLine parts={parts} spoken="," />',
  },
  {
    file: 'PlayerMatchSeasons.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{dotted(amount)}',
  },
  {
    file: 'MatchPreviewViews.tsx',
    reason: 'a caption of the row of marks above it, which ends one of two sides',
    text: 'De laatste vijf in de competitie, de oudste eerst',
  },
  {
    file: 'MatchPreviewViews.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: "{dotted(\n`${form.points} ${form.points === 1 ? 'punt' : 'punten'} · doelpunten ${form.goalsFor}–${form.goalsAgainst}`,\n)}",
  },
  {
    file: 'OpponentViews.tsx',
    reason: 'a text whose place is for #2950',
    text: "{venue === 'home' ? 'Alleen de thuiswedstrijden' : 'Alleen de uitwedstrijden'}",
  },
  {
    file: 'MatchViews.tsx',
    reason: 'a text whose place is for #2950',
    text: '{words === undefined ? `${matchesLine}.` : `${matchesLine}, in ${words}.`}',
  },
  {
    file: 'MatchViews.tsx',
    reason: 'a notice that data are behind, in its own colour, not a line about figures',
    text: 'Gegevens nog niet bijgewerkt',
  },
  {
    file: 'SeasonBySeasonCard.tsx',
    reason: 'a text whose place is for #2950',
    text: "{'De cijfers van alle seizoenen staan in '}",
  },
  { file: 'SeasonBySeasonCard.tsx', reason: 'a text whose place is for #2950', text: 'De plek kennen we nog niet.' },
  {
    file: 'FjouwerCrowdCard.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{choosersText(crowd.count)}.',
  },
  {
    file: 'MatchRatingsCard.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{supportersText(data.ratings.supporters)}.',
  },
  {
    file: 'app/fans/utblinker/RatingCards.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{supportersText(ratings.supporters)}.',
  },
  {
    file: 'SeasonUitblinkerCard.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{uitblinker.result.supporters}',
  },
  {
    file: 'app/page.tsx',
    reason: 'a line about one match or item (date, competition, round, count), not about the figures',
    text: '{headlineCount(news.items.length, news.days)}',
  },
  {
    file: 'MatchRatingsCard.tsx',
    reason: 'a line that names the source',
    text: 'Cijfers van bezoekers van de Fansite, 2001 tot 2007.',
  },
  {
    file: 'PredictionCrowdCard.tsx',
    reason: 'a line that names the source',
    text: 'Voorspellingen van bezoekers van de Fansite, 2001 tot 2007.',
  },
  {
    file: 'MatchReportCard.tsx',
    reason: 'a line that names the source',
    text: '{`Uit het archief van de Fansite, seizoen ${season}.`}',
  },
  { file: 'SeasonUitblinkerCard.tsx', reason: 'a line that names the source', text: '{uitblinker.source}' },
  { file: 'SupporterRatingsCards.tsx', reason: 'a line that names the source', text: '{oldSourceLine}' },
  { file: 'PlayerRatingsCard.tsx', reason: 'a line that names the source', text: '{oldSourceLine}' },
  {
    file: 'app/wedstrijden/[seizoen]/[wedstrijd]/record-page.tsx',
    reason: 'a line that names the source',
    text: '{`Bron: ${source}.`}',
  },
  {
    file: 'app/fans/fjouwer/PointsCards.tsx',
    reason: 'a line that names the source',
    text: 'Uit de wedstrijdgegevens van de redactie. Een correctie daarin corrigeert je punten.',
  },
  {
    file: 'fans/HighestGradesCard.tsx',
    reason: 'a text whose place is for #2950',
    text: '{`Iemand telt mee vanaf ${ratingMinimum} cijfers. ${yearWinnersSource}`}',
  },
  {
    file: 'MatchQuotesCard.tsx',
    reason: 'the way to have a text removed (#2950 puts it before the links)',
    text: 'Staat jouw bericht hier en wil je dat het weg is?',
  },
  {
    file: 'SearchViews.tsx',
    reason: 'advice on a search, not about the figures',
    text: '{`Dit zijn de ${maxResults} nieuwste resultaten. Zoek op meer woorden om er minder te krijgen.`}',
  },
  {
    file: 'app/fans/mijn-account/page.tsx',
    reason: 'help with a field of a form',
    text: 'Alleen om in te loggen. Niemand anders ziet het.',
  },
  {
    file: 'fans/StoryPageView.tsx',
    reason: 'what happens to a text of a fan, not about figures',
    text: 'Pas je stukje aan, dan gaat het opnieuw naar de redactie.',
  },
]

/** One thing in a card: a note, a paragraph in Meta, something that may follow, or the rest. */
type Item = { file: string; kind: 'meta'; line: number; text: string } | { kind: 'note' | 'other' | 'tail' }

/** The orders in which things can stand, one for each way the conditions can turn out. */
type Orders = Item[][]

/** The components that may stand after the last line of a card: links, strips and credits. */
const tail = /(^|\.)(CardLink|Strip|Row|AllPlayersLink)$|Credit/

const key = (item: Item) => (item.kind === 'meta' ? `meta ${item.file}:${item.line}` : item.kind)

/**
 * Keeps each order once. Only the number of notes and the end of an order matter, so runs of
 * the same thing that says nothing more become one, and a third note says nothing more.
 */
function distinct(orders: Orders): Orders {
  const found = new Map<string, Item[]>()

  for (const order of orders) {
    let notes = 0
    const short = order.filter((item, index) => {
      if (item.kind === 'note') {
        return ++notes <= 2
      }

      return index === 0 || key(item) !== key(order[index - 1] as Item)
    })

    found.set(short.map(key).join('|'), short)
  }

  return [...found.values()]
}

const then = (first: Orders, second: Orders): Orders =>
  distinct(first.flatMap((before) => second.map((after) => [...before, ...after])))

const nothing: Orders = [[]]

type Source = { file: ts.SourceFile; path: string }

const sources = new Map<string, Source>()

function parse(path: string, text = readFileSync(path, 'utf8')): Source {
  const known = sources.get(path)

  if (known !== undefined) {
    return known
  }

  const source = { file: ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), path }
  sources.set(path, source)

  return source
}

const sourceRoot = fileURLToPath(new URL('./', import.meta.url))

type Component = { body: ts.Node; source: Source }

/** The component with this name, as declared in the file or imported into it. */
function component(name: string, source: Source): Component | undefined {
  for (const statement of source.file.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === name && statement.body) {
      return { body: statement.body, source }
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        const value = declaration.initializer

        if (declaration.name.getText(source.file) === name && value && ts.isArrowFunction(value)) {
          return { body: value.body, source }
        }
      }
    }

    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const bindings = statement.importClause?.namedBindings
      const binding =
        bindings && ts.isNamedImports(bindings)
          ? bindings.elements.find((element) => element.name.text === name)
          : undefined

      if (binding) {
        const other = imported(source.path, statement.moduleSpecifier.text)

        return other && component((binding.propertyName ?? binding.name).text, other)
      }
    }
  }

  return undefined
}

/** The source file an import of the site points at, or undefined for a package. */
function imported(from: string, specifier: string): Source | undefined {
  const base = specifier.startsWith('#src/')
    ? resolve(sourceRoot, specifier.slice('#src/'.length))
    : specifier.startsWith('.')
      ? resolve(dirname(from), specifier)
      : undefined
  const path = base && [`${base}.tsx`, `${base}.ts`, `${base}/index.ts`].find((candidate) => existsSync(candidate))

  return path ? parse(path) : undefined
}

const open = new Set<ts.Node>()

/** What the component being read was given as its `children`, where its caller passed any. */
let given: Orders = nothing

/** The `children` a component is called with, such as in `recordsCard({ children })`. */
function passed(call: ts.CallExpression, source: Source): Orders | undefined {
  const [props] = call.arguments

  if (!props || !ts.isObjectLiteralExpression(props)) {
    return undefined
  }

  for (const property of props.properties) {
    if (property.name?.getText(source.file) === 'children') {
      return ts.isPropertyAssignment(property) ? walk(property.initializer, source) : given
    }
  }

  return undefined
}

/** What a component can render: the orders of each of its return statements. */
function rendered({ body, source }: Component, children: Orders = nothing): Orders {
  if (open.has(body)) {
    return nothing
  }

  open.add(body)
  const returned: ts.Expression[] = []
  const collect = (node: ts.Node) => {
    if (ts.isReturnStatement(node) && node.expression) {
      returned.push(node.expression)
    } else if (!ts.isFunctionLike(node)) {
      ts.forEachChild(node, collect)
    }
  }

  if (ts.isBlock(body)) {
    ts.forEachChild(body, collect)
  } else {
    returned.push(body as ts.Expression)
  }

  const orders =
    returned.length === 0
      ? nothing
      : withChildren(children, () => distinct(returned.flatMap((value) => walk(value, source))))
  open.delete(body)

  return orders
}

/** Reads something with `children` as what the component it is in was given. */
function withChildren<Result>(children: Orders, read: () => Result): Result {
  const outer = given
  given = children

  try {
    return read()
  } finally {
    given = outer
  }
}

const attribute = (element: ts.JsxOpeningLikeElement, name: string) =>
  element.attributes.properties.find(
    (property): property is ts.JsxAttribute => ts.isJsxAttribute(property) && property.name.getText() === name,
  )

const value = (element: ts.JsxOpeningLikeElement, name: string) => {
  const found = attribute(element, name)?.initializer

  return found && ts.isStringLiteral(found) ? found.text : undefined
}

/**
 * The `<Card>` elements of a file, with the orders of what can stand in each. A card in a
 * component that is given `children`, such as `ListPage`, is read once for each caller, with
 * what that caller passes.
 */
function cards(source: Source): { orders: Orders; where: string }[] {
  const found: { orders: Orders; where: string }[] = []
  const seen = new Set<ts.Node>()
  const visit = (node: ts.Node, at: Source) => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(at.file) === 'Card') {
      const line = at.file.getLineAndCharacterOfPosition(node.getStart(at.file)).line + 1
      const orders = node.children.reduce((all, child) => then(all, walk(child, at)), nothing)
      found.push({ orders, where: `${at.path.slice(sourceRoot.length)}:${line}` })
    }

    let own: Component | undefined
    let children: Orders | undefined

    if (ts.isJsxElement(node)) {
      own = component(node.openingElement.tagName.getText(at.file), at)
      children = own && node.children.reduce((all, child) => then(all, walk(child, at)), nothing)
    } else if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      own = component(node.expression.text, at)
      children = own && passed(node, at)
    }

    if (own && children && !seen.has(own.body)) {
      const { body, source: home } = own
      seen.add(body)
      withChildren(children, () => visit(body, home))
      seen.delete(body)
    }

    ts.forEachChild(node, (child) => visit(child, at))
  }
  visit(source.file, source)

  return found
}

function jsx(node: ts.JsxElement | ts.JsxSelfClosingElement, source: Source): Orders {
  const opening = ts.isJsxElement(node) ? node.openingElement : node
  const name = opening.tagName.getText(source.file)
  const children = ts.isJsxElement(node) ? [...node.children] : []
  const inside = () => children.reduce((orders, child) => then(orders, walk(child, source)), nothing)

  if (name === 'Card.Note' || name === 'DataLine') {
    return [[{ kind: 'note' }]]
  }

  if (tail.test(name)) {
    return [[{ kind: 'tail' }]]
  }

  if (name === 'Text') {
    if (value(opening, 'appearance') !== 'meta' || value(opening, 'as') === 'span') {
      return [[{ kind: 'other' }]]
    }

    const text = children
      .map((child) => child.getText(source.file))
      .join('')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n')
    const line = source.file.getLineAndCharacterOfPosition(node.getStart(source.file)).line + 1

    return [[{ file: source.path.slice(sourceRoot.length), kind: 'meta', line, text }]]
  }

  // A card in a card has its own foot.
  if (name === 'Card') {
    return [[{ kind: 'other' }]]
  }

  const own = component(name, source)

  if (own) {
    const orders = rendered(own, inside())

    // One that passes its props on as a whole doesn't name its children: they follow it.
    return children.length > 0 && !/\bchildren\b/.test(own.body.parent.getText()) ? then(orders, inside()) : orders
  }

  // An element or a component of a package: what is in it stands where it stands.
  return children.length > 0 ? inside() : [[{ kind: 'other' }]]
}

/** What an expression or a child of an element can render. */
function walk(node: ts.Node, source: Source): Orders {
  if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
    return jsx(node, source)
  }

  if (ts.isJsxFragment(node)) {
    return node.children.reduce((orders, child) => then(orders, walk(child, source)), nothing)
  }

  if (ts.isJsxExpression(node)) {
    return node.expression ? walk(node.expression, source) : nothing
  }

  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
    return walk(node.expression, source)
  }

  if (ts.isConditionalExpression(node)) {
    return distinct([...walk(node.whenTrue, source), ...walk(node.whenFalse, source)])
  }

  if (ts.isBinaryExpression(node)) {
    const operator = node.operatorToken.kind

    if (operator === ts.SyntaxKind.AmpersandAmpersandToken) {
      return distinct([...nothing, ...walk(node.right, source)])
    }

    if (operator === ts.SyntaxKind.QuestionQuestionToken || operator === ts.SyntaxKind.BarBarToken) {
      return distinct([...walk(node.left, source), ...walk(node.right, source)])
    }
  }

  if (ts.isCallExpression(node)) {
    const own = ts.isIdentifier(node.expression) ? component(node.expression.text, source) : undefined

    if (own) {
      return rendered(own, passed(node, source))
    }

    // A list made with map: what one of its items shows.
    const callback = node.arguments.find((argument) => ts.isArrowFunction(argument))

    return callback ? distinct([...nothing, ...rendered({ body: callback.body, source })]) : nothing
  }

  if (ts.isIdentifier(node)) {
    if (node.text === 'children') {
      return given
    }

    // An element kept in a constant, such as `const missing = <Card.Note>…`.
    let found: ts.Expression | undefined
    const search = (inner: ts.Node) => {
      if (ts.isVariableDeclaration(inner) && inner.name.getText(source.file) === node.text) {
        found = inner.initializer
      } else {
        ts.forEachChild(inner, search)
      }
    }
    search(source.file)

    return found && /<[A-Z]/.test(found.getText(source.file)) ? walk(found, source) : nothing
  }

  return nothing
}

const squash = (text: string) => text.replaceAll(/\s+/g, '')

/** What is wrong with the foot of the cards of a file, as one line for each. */
export function footProblems(source: Source, allowed = exceptions, used = new Set<object>()) {
  const two: string[] = []
  const byHand: string[] = []

  for (const { orders, where } of cards(source)) {
    if (orders.some((order) => order.filter((item) => item.kind === 'note').length > 1)) {
      two.push(where)
    }

    for (const order of orders) {
      // The end of the card, before the links and credits that may follow.
      for (let index = order.length - 1; index >= 0; index--) {
        const item = order[index] as Item

        if (item.kind === 'tail') {
          continue
        }

        if (item.kind !== 'meta') {
          break
        }

        const exception = allowed.find(
          (entry) => entry.file === item.file && squash(item.text).startsWith(squash(entry.text)),
        )

        if (exception) {
          used.add(exception)
        } else {
          byHand.push(`${where}: ${item.file}:${item.line} ${item.text}`)
          break
        }
      }
    }
  }

  return { byHand: [...new Set(byHand)], two: [...new Set(two)] }
}

const sourceFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name)

    if (entry.isDirectory()) {
      return sourceFiles(path)
    }

    return /\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name) ? [path] : []
  })

describe('the line at the foot of a card', () => {
  let made = 0
  const problems = (code: string, allowed: typeof exceptions = []) =>
    footProblems(parse(`${sourceRoot}made-up-${++made}.tsx`, code), allowed)

  it('fails on a small paragraph written by hand at the end of a card', () => {
    expect(problems('const a = <Card><Text appearance="meta">x</Text></Card>').byHand).toHaveLength(1)
    expect(
      problems('const a = <Card>{open && <Text appearance="meta">x</Text>}<CardLink href="/a">y</CardLink></Card>')
        .byHand,
    ).toHaveLength(1)
    expect(
      problems(
        'function Line() { return <Text appearance="meta">x</Text> }\nconst a = <Card><Line /><Card.Strip /></Card>',
      ).byHand,
    ).toHaveLength(1)
    expect(problems('const a = <Card><Card.Note>x</Card.Note><Text appearance="meta">y</Text></Card>').byHand).toEqual([
      'made-up-4.tsx:1: made-up-4.tsx:1 y',
    ])
  })

  it('lets a small paragraph stand elsewhere in a card, or as an exception with its reason', () => {
    expect(problems('const a = <Card><Text appearance="meta">x</Text><Text>y</Text></Card>').byHand).toEqual([])
    expect(problems('const a = <Card><Text appearance="meta">x</Text><Card.Note>y</Card.Note></Card>').byHand).toEqual(
      [],
    )
    expect(
      problems('const a = <Card><Text appearance="meta">x</Text></Card>', [
        { file: 'made-up-7.tsx', reason: 'a test', text: 'x' },
      ]).byHand,
    ).toEqual([])
  })

  it('fails on two such lines in one card, and not on one in each way a condition goes', () => {
    expect(problems('const a = <Card><Card.Note>x</Card.Note><DataLine /></Card>').two).toHaveLength(1)
    expect(
      problems('const a = <Card><DataLine />{open && <Card.Note>x</Card.Note>}<CardLink href="/a">y</CardLink></Card>')
        .two,
    ).toHaveLength(1)
    expect(
      problems('function Foot() { return <DataLine /> }\nconst a = <Card><Foot />{open && <Foot />}</Card>').two,
    ).toHaveLength(1)
    expect(problems('const a = <Card>{open ? <DataLine /> : <Card.Note>x</Card.Note>}</Card>').two).toEqual([])
  })

  it('reads what a component puts in its card as what each caller gives it', () => {
    const wrapper = 'function Box({ children }) { return <Card><Card.Note>x</Card.Note>{children}</Card> }\n'
    const outer = `${wrapper}function Outer({ children }) { return <Box>{children}</Box> }\n`

    expect(problems(`${wrapper}const a = <Box><DataLine /></Box>`).two).toHaveLength(1)
    expect(problems(`${wrapper}const a = <Box><Text appearance="meta">y</Text></Box>`).byHand).toHaveLength(1)
    expect(problems(`${wrapper}const a = Box({ children: <DataLine /> })`).two).toHaveLength(1)
    expect(problems(`${outer}const a = <Outer><DataLine /></Outer>`).two).toHaveLength(1)
    expect(problems(`${wrapper}const a = <Box><Text>y</Text></Box>`)).toEqual({ byHand: [], two: [] })
  })

  const used = new Set<object>()
  // Beheer is for the editors: its cards have their own small print about forms and lists.
  const found = sourceFiles(sourceRoot)
    .filter((path) => !/\/beheer\//.test(path))
    .map((path) => footProblems(parse(path), exceptions, used))

  it('is one for each card of the site', () => {
    expect(
      found.flatMap((problem) => problem.two),
      'A card has at most one Card.Note or DataLine: put the sentences in one.',
    ).toEqual([])
  })

  it('is a Card.Note or DataLine, not a small paragraph written by hand', () => {
    expect(
      found.flatMap((problem) => problem.byHand),
      'A small line at the foot of a card is a Card.Note or a DataLine, or an exception in this test with its reason.',
    ).toEqual([])
  })

  it('has no exception that no card needs', () => {
    expect(exceptions.filter((exception) => !used.has(exception))).toEqual([])
  })
})
