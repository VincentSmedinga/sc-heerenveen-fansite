'use client'

import type { ReactNode } from 'react'

import { Card, CardLink, Heading, Text } from '@fansite/design-system'

import { LogInFields, useLogIn } from '#src/app/fans/inloggen/LogInForm'
import { signUpPaths } from '#src/fans/sign-up-form'

// What a visitor who is not logged in sees instead of the form: the form of the link to log in,
// which comes back to this match.
export function LogInCard({ children, returnTo }: { children: ReactNode; returnTo: string }) {
  const logIn = useLogIn()

  return (
    <Card>
      {children}
      <Heading level={2}>Log eerst in</Heading>
      <Text>Met een account schrijf je een verhaal. Je krijgt een link en een code per mail, zonder wachtwoord.</Text>
      <LogInFields logIn={logIn} returnTo={returnTo} summaryLevel={3} />
      <CardLink href={signUpPaths.form}>Account maken</CardLink>
    </Card>
  )
}
