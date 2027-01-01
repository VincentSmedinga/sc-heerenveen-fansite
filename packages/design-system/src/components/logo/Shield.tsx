import { useId } from 'react'

import { Pompebled } from './Pompebled'

/*
 * The artwork keeps its own colours in both themes, like the SVG files in src/assets, which the
 * shield is copied from: blue-500, blue-700 and red-600 of the palette, and white. The text
 * beside it takes its colour from the tokens, so it follows the theme, and the header.
 */
const shieldPath =
  'M96,24A160,160 0 0,0 39.58,45.52A16,16 0 0,0 32,59.12A124.61,124.61 0 0,0 96,168A124.61,124.61 0 0,0 160,59.12A16,16 0 0,0 152.42,45.52A160,160 0 0,0 96,24Z'

type ShieldProps = {
  className: string
  /** The part of the drawing to show. The default leaves room round the shield. */
  viewBox?: string | undefined
}

/**
 * The shield of the logo: the Frisian bands and a pompeblêd. It is drawing only, so what holds
 * it gives the name. The class sets its size.
 */
export const Shield = ({ className, viewBox = '0 0 192 192' }: ShieldProps) => {
  // Every shield on a page needs ids of its own for the shape and the clipping path.
  const id = useId()
  const shield = `${id}-shield`
  const field = `${id}-field`

  // The width and height are for a page without the style sheet, such as during a deploy: the
  // shield is then small, not as wide as the page. The style sheet wins from them (#2721).
  return (
    <svg aria-hidden="true" className={className} focusable="false" height="48" viewBox={viewBox} width="48">
      <defs>
        <path d={shieldPath} id={shield} />
        <clipPath id={field}>
          <use href={`#${shield}`} />
        </clipPath>
      </defs>
      <use fill="none" href={`#${shield}`} stroke="#fff" strokeWidth={20} />
      <g clipPath={`url(#${field})`}>
        <rect fill="#fff" height={192} width={192} />
        <path d="M0,0H192V104.22L0,8.22Z" fill="#3575c4" />
        <path d="M0,79.78L192,175.78V192H0Z" fill="#3575c4" />
        <use fill="none" href={`#${shield}`} stroke="#fff" strokeWidth={20} />
      </g>
      <use fill="none" href={`#${shield}`} stroke="#07458e" strokeWidth={12} />
      <g transform="translate(95.27 93.05) scale(1.92)">
        <Pompebled fill="#c22826" />
      </g>
    </svg>
  )
}
