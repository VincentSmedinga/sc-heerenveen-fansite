/**
 * The bars of a Navigation keep how far they have been scrolled, from page to page: every link
 * loads a new page, and the HTML of the server shows a row at its start. The position is one
 * number for each bar in `sessionStorage`, so it never leaves the browser and is gone when the
 * tab closes. A browser that blocks storage throws as soon as it is touched: the row then just
 * starts at the start.
 */
const prefix = 'hf-row:'

/** The key of the position of the bar with this name. */
export const rowKey = (name: string) => `${prefix}${name}`

/** Puts the row where it was last left, if that was kept. */
export function restoreRowPosition(row: HTMLElement, key: string) {
  try {
    const saved = sessionStorage.getItem(key)

    if (saved !== null) {
      row.scrollLeft = Number(saved)
    }
  } catch {
    // Storage can be blocked.
  }
}

/** Keeps where the row is now. */
export function saveRowPosition(row: HTMLElement, key: string) {
  try {
    sessionStorage.setItem(key, String(row.scrollLeft))
  } catch {
    // Storage can be blocked.
  }
}

/**
 * The same as `restoreRowPosition` and `saveRowPosition` for the HTML of the server: a script
 * at the end of the row, so the row is put back before the page is drawn for the first time,
 * and a scroll is kept also before the script of the site has run. It reads the key from
 * `data-memory` on the row.
 *
 * It is a string, not a function written out with `toString`: the server and the browser would
 * write that out differently.
 */
export const restoreRowScript = `(function (row) {
  var key = row.getAttribute('data-memory')
  try {
    var saved = sessionStorage.getItem(key)
    if (saved !== null) row.scrollLeft = Number(saved)
  } catch (error) {}
  row.addEventListener('scroll', function () {
    try { sessionStorage.setItem(key, String(row.scrollLeft)) } catch (error) {}
  }, { passive: true })
})(document.currentScript.parentElement)`
