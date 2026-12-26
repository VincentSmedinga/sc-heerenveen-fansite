/**
 * The script that stands in the HTML of the server, inside the form of a `SeasonPicker`, and
 * runs while the browser reads the page: a visitor can use the list long before the script of
 * the site does. It notes on the list what the visitor did with it, so the picker knows that
 * when it starts (#2658). A list that the browser fills itself, after the back button or a
 * reload, sends no `change`, so it leaves no note.
 *
 * `hfChoice` is `sent` for a choice that sends the form, and `key` for one made with a key
 * that still waits for Enter, as the picker does. Such a choice is put back when the list
 * loses the focus. It is a property and not an attribute, so React finds the HTML it expects.
 *
 * It also describes the list with the line that says that the page changes at once (the
 * form names it in `data-hint`): a choice made now changes the page too (WCAG 3.2.2). Without
 * script the list has no description.
 *
 * It is a string, not a function written out with `toString`: the server and the browser would
 * write that out differently. The keys are those of `choosesByKey`.
 */
export const recordEarlyChoice = `(function (form) {
  var list = form.elements.namedItem('seizoen')
  var byKey = false
  list.setAttribute('aria-describedby', form.getAttribute('data-hint'))
  list.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      if (list.hfChoice === 'key') list.hfChoice = 'sent'
    } else if (
      !event.altKey && !event.ctrlKey && !event.metaKey &&
      /^(Arrow(Up|Down|Left|Right)|Home|End|Page(Up|Down)|[^ ])$/.test(event.key)
    ) {
      byKey = true
    }
  })
  list.addEventListener('keyup', function () { byKey = false })
  list.addEventListener('pointerdown', function () { byKey = false })
  list.addEventListener('change', function () { list.hfChoice = byKey ? 'key' : 'sent' })
  list.addEventListener('blur', function () {
    byKey = false
    if (list.hfChoice !== 'key') return
    delete list.hfChoice
    for (var i = 0; i < list.options.length; i++) {
      if (list.options[i].defaultSelected) list.selectedIndex = i
    }
  })
})(document.currentScript.parentElement)`
