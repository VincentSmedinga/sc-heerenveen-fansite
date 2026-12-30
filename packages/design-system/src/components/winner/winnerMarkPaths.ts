/*
 * The drawing of the mark of an Uitblinker: the pompeblêd of the crest (pompebledPath, tilted
 * as there, never upright: it would read as a heart) with beams that follow its outline. The
 * large one has twelve beams, long and short in turn, and room for a grade in the lower half
 * of the leaf. The small one has eleven dots, and no grade. The coordinates are those of the
 * leaf before it is tilted. Winner.Mark and the watermark of the Útblinker draw it
 * (card-watermark.css has the large one as text; a test keeps it equal). The icon
 * `winner-mark` is the leaf alone.
 */

/** The width of the white rim round the leaf, half of which shows. */
export const winnerRimWidth = 2.6

export const winnerMarks = {
  large: {
    beams:
      'M0.97,-17.18L2.51,-21.30M8.27,-12.39L8.96,-13.38M15.05,-7.62L18.12,-10.77' +
      'M18.26,0.14L19.46,0.14M15.00,7.86L18.34,10.71M8.26,12.89L8.75,13.99' +
      'M0.01,14.53L-0.11,18.93M-8.09,12.22L-8.75,13.23M-13.35,5.70L-17.37,7.49' +
      'M-15.00,-2.55L-16.20,-2.58M-12.87,-10.82L-16.78,-12.84M-7.13,-16.79L-7.63,-17.88',
    beamWidth: 2.7,
    viewBox: '-20.4 -22.7 42.9 42.9',
  },
  small: {
    beams:
      'M0.97,-17.93L0.97,-17.94M9.25,-12.57L9.26,-12.58M16.78,-6.82L16.79,-6.82' +
      'M18.64,2.50L18.65,2.50M13.37,10.48L13.37,10.49M4.75,14.77L4.76,14.78' +
      'M-4.71,14.53L-4.71,14.54M-12.44,8.81L-12.45,8.81M-15.61,-0.17L-15.62,-0.17' +
      'M-14.17,-9.69L-14.18,-9.70M-8.16,-17.03L-8.16,-17.04',
    beamWidth: 4.4,
    viewBox: '-17.8 -20.9 38.7 38.7',
  },
} as const
