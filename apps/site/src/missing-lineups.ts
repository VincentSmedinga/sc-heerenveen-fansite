/** The sentence about the line-ups we lack, under a card that counts from them. */
export const missingLineups = (seasons: string | undefined, what: string) =>
  seasons !== undefined &&
  `Van ${seasons} hebben we niet alle opstellingen. ${what} alleen de opstellingen die we hebben.`
