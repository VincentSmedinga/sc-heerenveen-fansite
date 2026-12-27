import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MatchThenDay } from './MatchThenDay'

const render = (named: boolean) =>
  renderToStaticMarkup(
    <MatchThenDay date="2009-10-24" day="24 okt 2009" named={named}>
      Testclub
    </MatchThenDay>,
  )

describe('a match with its day after it', () => {
  it('is heard with a comma and the day', () => {
    expect(render(false)).toContain('<span class="hf-visually-hidden">,</span>')
    expect(render(false)).toContain('<time dateTime="2009-10-24"')
    expect(render(false)).not.toContain('<time aria-hidden')
  })

  it('leaves the day to the link when its name has it, and shows the same (#2747)', () => {
    expect(render(true)).not.toContain('hf-visually-hidden')
    expect(render(true)).toContain('<time aria-hidden="true" dateTime="2009-10-24"')
    expect(render(true)).toContain('24 okt 2009</time>')
  })
})
