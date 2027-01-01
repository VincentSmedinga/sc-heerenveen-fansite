import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TaskList } from './TaskList'

const tasks = [
  {
    href: '#een',
    label: 'De feed van Testkrant mislukt',
    moment: 'sinds gisteren 14:10',
    tag: 'Storing',
    tone: 'attention',
  },
  { href: '#twee', label: '2 berichten van bezoekers', tag: 'Wacht op jou', tone: 'todo' },
] as const

describe('TaskList', () => {
  it('gives each task an item with its link, in the order given', () => {
    render(<TaskList tasks={tasks} />)

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['De feed van Testkrant mislukt', '#een'],
      ['2 berichten van bezoekers', '#twee'],
    ])
  })

  it('puts the moment in the row of its task, and none when it is not known', () => {
    render(<TaskList tasks={tasks} />)

    const [first, second] = screen.getAllByRole('listitem')

    expect(first?.textContent).toContain('sinds gisteren 14:10')
    expect(second?.querySelector('.hf-task-moment')).toBeNull()
  })

  it('has the tag before and after the link, so the stylesheet shows the one in order', () => {
    render(<TaskList tasks={tasks.slice(0, 1)} />)

    const parts = [...screen.getByRole('listitem').children].map((part) => part.className)

    expect(parts).toEqual(['hf-task-tag-before', 'hf-task-link', 'hf-task-tag-after', 'hf-meta hf-task-moment'])
    expect(screen.getAllByText('Storing')).toHaveLength(2)
  })
})
