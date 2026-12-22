export type HeadProps = {
  /**
   * The address of a script of the site that runs once the page is read, such as
   * `/stats.js`. It is a classic script with `defer`, on the same origin as the page.
   */
  deferredScript?: string | undefined
  /**
   * The address of a script of the site that runs before the first paint, such as `/theme.js`.
   * It is a classic script that blocks, on purpose, and it is on the same origin as the page.
   * Next.js adds everything else, from its Metadata API.
   */
  script?: string
}

/**
 * The `head` element of a page, for the scripts of the site that Next.js can't put there: one
 * that runs before the first paint and one that waits until the page is read. The script that
 * puts a visitor's choice of theme on the page is an example of the first, because a script
 * that waits for the app to start comes too late and the page flashes. Next.js fills the rest
 * of the `head` from its Metadata API. Put it in `Root`, before `Body`.
 */
export const Head = ({ deferredScript, script }: HeadProps) => (
  <head>
    {script === undefined ? null : <script src={script} />}
    {deferredScript === undefined ? null : <script defer src={deferredScript} />}
  </head>
)
