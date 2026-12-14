/** One declaration of a stylesheet, with its selector and the at-rules around it. */
export type Rule = { conditions: string[]; declaration: string; selector: string }

const squash = (text: string) => text.replaceAll(/\s+/gu, ' ').trim()

/** The selectors of a list, split at the commas that are not between brackets. */
function selectorsOf(list: string) {
  const selectors: string[] = []
  let depth = 0
  let selector = ''

  for (const character of list) {
    depth += character === '(' ? 1 : character === ')' ? -1 : 0

    if (character === ',' && depth === 0) {
      selectors.push(selector)
      selector = ''
    } else {
      selector += character
    }
  }

  return [...selectors, selector].map(squash)
}

/** A nested selector written out: `&` stands for the parent; without it the child follows. */
const nested = (parents: string[], child: string) =>
  parents.flatMap((parent) =>
    selectorsOf(child).map((selector) =>
      selector.includes('&') ? selector.replaceAll('&', parent) : squash(`${parent} ${selector}`),
    ),
  )

/** Every declaration of a stylesheet, for the tests that read one. Comments go first. */
export function rulesOf(css: string): Rule[] {
  const rules: Rule[] = []
  const open: { conditions: string[]; selectors: string[] }[] = [{ conditions: [], selectors: [''] }]
  let text = ''

  for (const character of css.replaceAll(/\/\*.*?\*\//gsu, '')) {
    const { conditions, selectors } = open.at(-1) ?? { conditions: [], selectors: [''] }

    if (character === '{') {
      const prelude = squash(text)

      open.push(
        prelude.startsWith('@')
          ? { conditions: [...conditions, prelude], selectors }
          : { conditions, selectors: nested(selectors, prelude) },
      )
      text = ''
    } else if (character === ';' || character === '}') {
      if (squash(text).includes(':')) {
        rules.push(...selectors.map((selector) => ({ conditions, declaration: squash(text), selector })))
      }

      if (character === '}') open.pop()
      text = ''
    } else {
      text += character
    }
  }

  return rules
}
