import { useState } from 'react'
import { expect, userEvent } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card, type CardSurface } from '../card/Card'
import { type Size, sizes } from '../size'
import { SegmentedControl, type SegmentedControlOption } from './SegmentedControl'

const themes = [
  { icon: 'sun', label: 'Licht', value: 'light' },
  { icon: 'moon', label: 'Donker', value: 'dark' },
] as const satisfies readonly SegmentedControlOption<string>[]

const periods = [
  { label: 'Week', value: 'week' },
  { label: 'Maand', value: 'month' },
  { label: 'Seizoen', value: 'season' },
] as const satisfies readonly SegmentedControlOption<string>[]

const quarters = [
  { label: 'Eerste', value: 'first' },
  { label: 'Tweede', value: 'second' },
  { label: 'Derde', value: 'third' },
  { label: 'Vierde', value: 'fourth' },
] as const satisfies readonly SegmentedControlOption<string>[]

const meta = preview.meta({
  argTypes: {
    options: {
      control: 'object',
      description: 'De keuzes, in volgorde: twee tot vier, elk met een tekst en eventueel een pictogram.',
    },
    size: {
      control: 'radio',
      description: 'De maat van de schakelaar.',
      options: sizes,
    },
    value: { control: 'text', description: 'De waarde van de gekozen keuze.' },
  },
  component: SegmentedControl,
  parameters: {
    docs: {
      description: {
        component: [
          'Een baan met een paar keuzes naast elkaar, waarvan er precies één gekozen is, zoals Licht en Donker. Je kiest hem voor een keuze uit een paar opties die meteen werkt, zonder een knop om te bevestigen.',
          'Is de keuze een adres, zodat ze ook zonder JavaScript moet werken, kies dan SegmentedLinks. Het component bewaart niets: de pagina geeft de waarde en handelt de wijziging af.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Formulier/SegmentedControl',
})

// The page holds the value; the story holds it here, and starts again when the controls
// change it.
const Example = ({
  label = 'Thema',
  options,
  size,
  start,
}: {
  label?: string
  options: readonly SegmentedControlOption<string>[]
  size: Size
  start: string
}) => {
  const [value, setValue] = useState(start)

  return <SegmentedControl key={start} label={label} onChange={setValue} options={options} size={size} value={value} />
}

export const Default = meta.story({
  args: { label: 'Thema', onChange: () => undefined, options: themes, size: 'default', value: 'light' },
  name: 'Schakelaar',
  render: ({ label, options, size = 'default', value }) => (
    <Example label={label} options={options} size={size} start={value} />
  ),
})

export const Small = meta.story({
  args: { label: 'Periode', onChange: () => undefined, options: periods, size: 'small', value: 'month' },
  name: 'Kleine maat',
  render: ({ label, options, size = 'default', value }) => (
    <Example label={label} options={options} size={size} start={value} />
  ),
})

export const FourOptions = meta.story({
  args: { label: 'Kwart', onChange: () => undefined, options: quarters, size: 'default', value: 'third' },
  name: 'Vier keuzes',
  render: ({ label, options, size = 'default', value }) => (
    <Example label={label} options={options} size={size} start={value} />
  ),
})

const venues = [
  { label: 'Alle', value: 'all' },
  { icon: 'house', label: 'Thuis', value: 'home' },
  { icon: 'bus', label: 'Uit', value: 'away' },
] as const satisfies readonly SegmentedControlOption<string>[]

export const HomeAndAway = meta.story({
  args: { label: 'Waar we speelden', onChange: () => undefined, options: venues, size: 'small', value: 'home' },
  name: 'Thuis en uit met een pictogram, en niets bij Alle',
  render: ({ label, options, size = 'default', value }) => (
    <Example label={label} options={options} size={size} start={value} />
  ),
})

const surfaces: { label: string; surface: CardSurface }[] = [
  { label: 'Wit vlak', surface: 'default' },
  { label: 'Sterk vlak', surface: 'strong' },
  { label: 'Zacht vlak', surface: 'soft' },
  { label: 'Warm vlak', surface: 'warm' },
]

export const OnSurfaces = meta.story({
  name: 'Op elk vlak',
  parameters: {
    docs: { description: { story: 'De baan is doorzichtig, dus hij past op de pagina en op elk vlak van een kaart.' } },
  },
  render: () => (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <Example label="Thema op de pagina" options={themes} size="default" start="light" />
      {surfaces.map(({ label, surface }) => (
        <Card as="div" key={surface} surface={surface}>
          <Example label={`Thema op het ${label.toLowerCase()}`} options={themes} size="default" start="light" />
        </Card>
      ))}
    </div>
  ),
})

export const Choosing = meta.story({
  args: { label: 'Thema', onChange: () => undefined, options: themes, size: 'default', value: 'light' },
  name: 'De knop schuift naar een andere keuze',
  parameters: {
    docs: {
      description: {
        story: 'Een klik op een andere keuze laat de knop erheen schuiven. Met minder beweging springt hij.',
      },
    },
  },
  play: async ({ canvas }) => {
    const group = canvas.getByRole('group', { name: 'Thema' })

    const thumbAt = () => Number.parseFloat(group.style.getPropertyValue('--hf-segmented-x'))

    await expect(thumbAt()).toBe(canvas.getByRole('button', { name: 'Licht' }).offsetLeft)
    await userEvent.click(canvas.getByRole('button', { name: 'Donker' }))
    await expect(canvas.getByRole('button', { name: 'Donker' })).toHaveAttribute('aria-pressed', 'true')
    await expect(canvas.getByRole('button', { name: 'Licht' })).toHaveAttribute('aria-pressed', 'false')
    await expect(thumbAt()).toBe(canvas.getByRole('button', { name: 'Donker' }).offsetLeft)
  },
  render: ({ label, options, size = 'default', value }) => (
    <Example label={label} options={options} size={size} start={value} />
  ),
})
