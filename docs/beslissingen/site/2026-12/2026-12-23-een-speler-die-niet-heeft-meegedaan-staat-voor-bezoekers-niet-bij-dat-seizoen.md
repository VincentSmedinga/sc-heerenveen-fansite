# Een speler die niet heeft meegedaan, staat voor bezoekers niet bij dat seizoen

- **Datum:** 23 december 2026
- **Besluit:** voor bezoekers bestaat een seizoen niet voor een speler die uit de selectie is en er in geen opstelling staat, geen doelpunt heeft en geen wedstrijden of doelpunten in de cijfers van de selectietabel (#2412).
  Heeft hij geen ander seizoen, dan heeft hij geen pagina, staat hij niet in de sitemap en vindt het zoeken hem niet.
  - **Eén regel:** `tookPart` in `@fansite/db/took-part`, als voorwaarde in de query, en `publicSlug` voor een link.
    De publieke vragen naar de selecties gebruiken ze.
    Wie alleen vraagt naar wie in de selectie zit, heeft ze niet nodig, en eerdere rondes van Fjouwer houden hun namen.
  - **Geen nieuwe kolom:** wat bezoekers zien, volgt uit de gegevens.
  - **De persoon houdt zijn slug**, zodat het adres na terugzetten hetzelfde is.
  - **Terugzetten** gaat met de knop "Weer in de selectie zetten" in de kaart "Selectie".
    Het staat in het logboek als een wijziging van een speler (`player.edit`), want een eigen actie vraagt een migratie.
- **Waarom:** iemand die het hele seizoen was verhuurd, hoort niet bij de spelers van dat seizoen.
- **Alternatieven:** hem laten staan; hem tonen als verhuurd; een eigen merk op het formulier.
