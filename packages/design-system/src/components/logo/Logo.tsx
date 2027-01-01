import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { Shield } from './Shield'

export type LogoProps = Omit<ComponentPropsWithoutRef<'span'>, 'aria-label' | 'children' | 'role'>

/**
 * The logo of the Fansite: the shield with the Frisian bands and a pompeblêd, and the
 * wordmark. The wordmark is text in the Truculenta of the type style, so it takes the colour of
 * the theme. The whole logo is one image with the name "sc Heerenveen Fansite".
 */
export const Logo = ({ className, ...props }: LogoProps) => (
  <span {...props} aria-label="sc Heerenveen Fansite" className={classNames('hf-logo', className)} role="img">
    <Shield className="hf-logo-mark" />
    <span className="hf-logo-wordmark hf-wordmark">sc Heerenveen Fansite</span>
  </span>
)
