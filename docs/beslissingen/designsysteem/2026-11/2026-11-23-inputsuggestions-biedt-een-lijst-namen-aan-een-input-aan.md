# InputSuggestions biedt een lijst namen aan een Input aan

- **Datum:** 23 november 2026
- **Besluit:** `InputSuggestions` (`id`, `suggestions`) is een `<datalist>` met een optie per suggestie, en een `Input` noemt hem met `list`.
  Het staat één keer in de pagina, en elk veld dat de suggesties aanbiedt verwijst ernaar.
  Het is een deel van de pagina van Input in Storybook, als de story Met suggesties, en geen component met een eigen pagina.
- **Waarom:** de sjablonen van de site bevatten geen HTML-elementen (zie de regel in `eslint.config.js`), en een `<datalist>` per veld zou de lijst bij elke rij van een tabel herhalen.
- **Alternatieven:** een prop `suggestions` op `Input` die zelf de lijst rendert (de lijst komt dan bij elke rij opnieuw in de pagina); een eigen keuzeveld met JavaScript (meer code, en de toegankelijkheid van een eigen component).
