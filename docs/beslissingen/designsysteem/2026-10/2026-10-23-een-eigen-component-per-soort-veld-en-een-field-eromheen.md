# Een eigen component per soort veld, en één Field eromheen

- **Datum:** 23 oktober 2026
- **Besluit:** `Input`, `Textarea` en `Select` zijn eigen componenten, en `Field` zet er het label, de hulptekst en de foutmelding omheen.
  Er is geen `TextField` met een `type`-prop voor alles.
  Verder zijn er `Form`, `Button`, `ErrorSummary` en `Honeypot`.
- **Waarom:** `Select` en `Textarea` hebben andere eigenschappen dan `Input`; één component met alles wordt een berg condities.
  `Field` regelt de koppeling van label en fout op één plek.
  De sjablonen van de site mogen geen HTML bevatten (zie _Sjablonen bevatten geen HTML, alleen componenten uit het designsysteem_), dus ook de `option` van een keuzelijst is een component: `Select.Option`.
- **Alternatieven:** één `TextField` voor alles; of de HTML-elementen in de site toestaan voor formulieren, door de regel te verzwakken.
- **Buiten dit besluit:** een vinkje, een keuzerondje en een bestandsveld.
  Die komen met het eerste issue dat ze nodig heeft.
