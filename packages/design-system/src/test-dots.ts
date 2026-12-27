import { render as renderPlain } from '@testing-library/react'

/*
 * The middle dot of a `Dot` is drawn by CSS, which a test has none of. This `render` writes it
 * in, hidden from a screen reader, so a test can say where the dots are.
 */
export const render: typeof renderPlain = ((...args: Parameters<typeof renderPlain>) => {
  const result = renderPlain(...args)

  for (const dot of result.baseElement.querySelectorAll('.hf-dot')) {
    const mark = document.createElement('span')

    mark.setAttribute('aria-hidden', 'true')
    mark.textContent = '·'
    dot.replaceChildren(' ', mark, ' ')
  }

  return result
}) as typeof renderPlain
