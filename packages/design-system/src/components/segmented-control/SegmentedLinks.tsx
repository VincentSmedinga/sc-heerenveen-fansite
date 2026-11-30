'use client'

import { type ComponentPropsWithoutRef, useRef } from 'react'

import { classNames } from '../classNames'
import { attachIcon } from '../icon/attachIcon'
import { type FilledIconName, Icon } from '../icon/Icon'
import { type Size, sizeClassName } from '../size'
import { SegmentedLabel, useSegmentedThumb } from './segmented'

export type SegmentedLinksOption = {
  /** Where the link goes. */
  href: string
  /**
   * An icon in front of the text. The current link has its filled drawing and the others the
   * line, so the icon is a second sign of what is chosen, never the only one.
   */
  icon?: FilledIconName
  /** What the link says. */
  label: string
  /** Tells the options apart: the page gives the value of the option it shows. */
  value: string
}

export type SegmentedLinksProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * Smaller letters and less room round them, at the standard height of the target. For four
   * options on a phone, where the standard letters do not fit.
   */
  compact?: boolean
  /** The name of the group, for a screen reader, such as "Welke wedstrijden". */
  label: string
  /** The links, in order. */
  options: readonly SegmentedLinksOption[]
  /** `default` is the standard size. `small` is lower, for a switch next to the content. */
  size?: Size
  /** The value of the option the page shows now. */
  value: string
}

/**
 * The same choice as a SegmentedControl, for a choice that is an address and so works without
 * JavaScript: each option is a link, and the one the page shows has `aria-current="page"`. It
 * is a group with a name, a track with a thumb under the current option and heavier letters on
 * it, so it shows without colour. It holds no state: the page gives the value and the
 * addresses, and without script a press loads the page of that option; a page that wants to
 * change the choice in the browser takes the click on the group (`onClick`) and gives the new
 * value.
 */
export const SegmentedLinks = ({
  className,
  compact = false,
  label,
  options,
  size = 'default',
  style,
  value,
  ...props
}: SegmentedLinksProps) => {
  const group = useRef<HTMLDivElement>(null)

  useSegmentedThumb(group, value)

  return (
    <div
      {...props}
      aria-label={label}
      className={classNames('hf-segmented-control', sizeClassName(size), compact && 'hf-segmented-compact', className)}
      ref={group}
      role="group"
      style={style}
    >
      {options.map((option) => (
        <a aria-current={option.value === value ? 'page' : undefined} href={option.href} key={option.value}>
          <SegmentedLabel text={option.label}>
            {option.icon === undefined
              ? option.label
              : attachIcon(
                  option.label,
                  <Icon appearance={option.value === value ? 'filled' : 'line'} name={option.icon} />,
                  'before',
                )}
          </SegmentedLabel>
        </a>
      ))}
    </div>
  )
}
