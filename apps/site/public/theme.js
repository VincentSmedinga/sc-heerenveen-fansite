// Puts the theme a visitor chose on the html element before the first paint, so a dark choice
// on a light system never flashes light. A classic script in the head of every page (see
// src/app/layout.tsx); src/theme.ts takes over once the page has loaded. Without a choice it
// does nothing, and the colours follow the system. Keep the key and the rule the same as in
// src/theme.ts. It does the same for the item Beheer in the main menu of an editor.
;(() => {
  try {
    const choice = localStorage.getItem('fansite-theme')

    if (choice === 'light' || choice === 'dark') {
      document.documentElement.dataset.theme = choice
    }
  } catch {
    // Storage can be blocked: follow the system then.
  }

  try {
    // An editor gets Beheer in the main menu from the first paint (see src/admin-marker.ts,
    // which has the same key and value, and SiteNavigation).
    if (localStorage.getItem('fansite-beheer') === '1') {
      document.documentElement.dataset.hfReveal = ''
    }
  } catch {
    // Storage can be blocked: the menu then has no item Beheer.
  }
})()
