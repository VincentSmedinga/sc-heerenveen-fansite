import { useId } from 'react'

// The pentagons and the seams of the ball, worked out once: a large pentagon a little off the
// centre, and a line from each corner to a pentagon at the rim. A clip keeps them in the ball.
const ballPatches =
  'M8.50 5.30L12.11 7.93L10.73 12.17L6.27 12.17L4.89 7.93ZM8.50 3.70L4.89 1.07L6.27 -3.17L10.73 -3.17L12.11 1.07ZM13.64 7.43L15.02 3.18L19.48 3.18L20.86 7.43L17.25 10.06ZM11.67 13.47L16.14 13.47L17.52 17.72L13.91 20.34L10.29 17.72ZM5.33 13.47L6.71 17.72L3.09 20.34L-0.52 17.72L0.86 13.47ZM3.36 7.43L-0.25 10.06L-3.86 7.43L-2.48 3.18L1.98 3.18Z'
const ballSeams =
  'M8.50 5.30L8.50 3.70M12.11 7.93L13.64 7.43M10.73 12.17L11.67 13.47M6.27 12.17L5.33 13.47M4.89 7.93L3.36 7.43M12.11 1.07L15.02 3.18M17.25 10.06L16.14 13.47M10.29 17.72L6.71 17.72M0.86 13.47L-0.25 10.06M1.98 3.18L4.89 1.07'

type FootballProps = {
  cx?: number | undefined
  cy?: number | undefined
  /** The seams between the pentagons. A very small ball is drawn without them. */
  detail?: boolean | undefined
  /** The radius, in the square of 16 by 16 of the icons. */
  r?: number | undefined
  /** The width of the rim in that square. `inherit` takes the line of the svg around it. */
  rimWidth?: 'inherit' | number | undefined
  /** Whether the ball is filled behind its pentagons. */
  surface?: boolean | undefined
}

/**
 * The one football of the design system, to place inside an <svg> with a square of 16 by 16:
 * the ball of the goals column, which the icons of the tables, the events of a match and `Icon`
 * share. Its colours are in football.css: `--hf-football-colour` changes the rim, the
 * pentagons and the seams. It has a clip of its own: two balls on one page would otherwise
 * share an id, and a hidden one would break the clip of the other. A smaller ball (the
 * hat-trick) is drawn from the same ball, scaled, and a rim given as a number keeps that width.
 */
export const Football = ({ cx = 8, cy = 8, detail = true, r = 7.4, rimWidth = 1.2, surface = true }: FootballProps) => {
  const clip = useId()
  const scale = r / 7.4
  const body = (
    <>
      <clipPath id={clip}>
        <circle cx="8" cy="8" r="7.4" />
      </clipPath>
      {surface && <circle className="hf-football-surface" cx="8" cy="8" r="7.4" />}
      <g clipPath={`url(#${clip})`}>
        <path className="hf-football-patches" d={ballPatches} />
        {detail && <path className="hf-football-seams" d={ballSeams} />}
      </g>
      <circle
        className="hf-football-rim"
        cx="8"
        cy="8"
        r="7.4"
        style={rimWidth === 'inherit' ? undefined : { strokeWidth: rimWidth / scale }}
      />
    </>
  )

  return scale === 1 && cx === 8 && cy === 8 ? (
    body
  ) : (
    <g
      transform={`translate(${(cx - 8 * scale).toFixed(2)} ${(cy - 8 * scale).toFixed(2)}) scale(${scale.toFixed(3)})`}
    >
      {body}
    </g>
  )
}
