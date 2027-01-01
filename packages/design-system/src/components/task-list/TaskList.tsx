import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { Link } from '../link/Link'
import { List } from '../list/List'
import { Tag, type TagProps } from '../tag/Tag'

/** One task: what it is, where it is done and since when it waits. */
export type Task = {
  href: string
  /** The words of the link. They say what waits, also read on their own. */
  label: string
  /** When, such as `sinds gisteren 14:10`. Left out when the time is not known. */
  moment?: string | undefined
  /** The word of the tag, such as `Storing`. */
  tag: string
  /** The tone of the tag. */
  tone: NonNullable<TagProps['tone']>
}

export type TaskListProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The tasks, the most urgent first. */
  tasks: readonly Task[]
}

/**
 * A list of work that waits, with a line between the rows: a tag, the link and the moment. In a
 * narrow place the link stands first, with the tag and the moment under it. The tag is then in
 * the code twice and shown once, so the order in the code is the order on the screen.
 * task-list.css gives it its look.
 */
export const TaskList = ({ className, tasks, ...props }: TaskListProps) => (
  <div {...props} className={classNames('hf-task-list', className)}>
    <List lines role="list">
      {tasks.map(({ href, label, moment, tag, tone }) => (
        <List.Item className="hf-task" key={`${href} ${label}`}>
          <span className="hf-task-tag-before">
            <Tag tone={tone}>{tag}</Tag>
          </span>
          <Link className="hf-task-link" href={href}>
            {label}
          </Link>
          <span className="hf-task-tag-after">
            <Tag tone={tone}>{tag}</Tag>
          </span>
          {moment === undefined ? null : <span className="hf-meta hf-task-moment">{moment}</span>}
        </List.Item>
      ))}
    </List>
  </div>
)
