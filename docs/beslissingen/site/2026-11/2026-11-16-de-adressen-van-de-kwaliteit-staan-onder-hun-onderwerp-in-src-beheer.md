# De adressen van de kwaliteit staan onder hun onderwerp, in `src/beheer`

- **Datum:** 16 november 2026
- **Besluit:** de adressen van de lijsten staan onder het onderwerp, als constanten in `src/beheer`, en een vaste naam overlapt geen dynamisch deel van hetzelfde niveau (#1303).
  De wedstrijden (#1304): `matchQualityPath` is `/beheer/wedstrijden/kwaliteit`, met `/beheer/wedstrijden/kwaliteit/<seizoen>` (`seasonTablePath`) en `/beheer/wedstrijden/kwaliteit/formaties` (`unusualFormationsPath`).
  `kwaliteit` staat naast `nieuw` en `[id]` onder `/beheer/wedstrijden`, en `formaties` naast `[seizoen]`: een seizoen is `2005-06` en een vaste naam wint in Next.js, dus ze botsen niet.
  `qualityPath` (`/beheer/kwaliteit`) bestond tot #1306 voor de lijsten die nog niet verhuisd waren, en is weg.
- **Waarom:** Next.js haalt anders adressen door elkaar, en de balk markeert Wedstrijden bij elke pagina eronder, zonder uitzondering in `screens.ts`.
- **Alternatieven:** `/beheer/kwaliteit` laten bestaan voor de wedstrijden (dat blijft het onderdeel Kwaliteit dat we weghalen); `/beheer/wedstrijden/gaten` (de tabel heet bij de redactie Kwaliteit).
