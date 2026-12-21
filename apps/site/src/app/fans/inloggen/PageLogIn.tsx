'use client'

import type { ReactNode } from 'react'

import { Disclosure, Link, LogInCard } from '@fansite/design-system'

import { logInExplanation, logInNoPassword } from '#src/fans/log-in-form'
import { signUpPaths } from '#src/fans/sign-up-form'

import { LogInFields, useLogIn } from './LogInForm'

/**
 * The way in on a page of Fans (issue 1660): the card to log in (LogInCard), with what logging
 * in is for and the form of the page to log in, so a fan asks for the link without going to
 * another page first. After logging in the fan comes back to `returnTo`. It is the same card on
 * a page of its own and inside the card of a game; inside another card it takes its own place
 * (see log-in-card.css). The card and what is in it are left off paper, where the form can't
 * be sent (issue 2167); what stands above it stays.
 */
export function PageLogIn({
  before,
  behind,
  idPrefix,
  level,
  message,
  returnTo,
}: {
  /** What stands above it, inside the fold of `behind`. */
  before?: ReactNode
  /** Puts it behind a fold with this summary, which opens when the form came back. */
  behind?: ReactNode
  /** Goes before the ids of the form, for a page with more than one: `wedstrijd-12-`. */
  idPrefix?: string
  /** The level of the heading Inloggen, one under the heading above the card. */
  level: 2 | 3
  /** What logging in is for on this page: one sentence. */
  message: string
  returnTo: string | undefined
}) {
  const logIn = useLogIn()
  const [{ error, failure }] = logIn
  const card = (
    <LogInCard
      className="hf-screen-only"
      id={`${idPrefix ?? ''}inloggen`}
      level={level}
      message={`${message} ${logInExplanation} ${logInNoPassword}`}
    >
      <LogInFields
        beside={
          <Link href={signUpPaths.form} icon="person-plus">
            Maak een account
          </Link>
        }
        {...(idPrefix === undefined ? {} : { idPrefix })}
        logIn={logIn}
        returnTo={returnTo}
        summaryLevel={level === 3 ? 4 : 3}
      />
    </LogInCard>
  )

  return behind === undefined ? (
    <>
      {before}
      {card}
    </>
  ) : (
    <Disclosure open={error !== undefined || failure !== undefined} summary={behind}>
      {before}
      {card}
    </Disclosure>
  )
}
