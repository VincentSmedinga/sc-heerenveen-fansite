# `FormChart` krijgt de punten voor winst als eigenschap

- **Datum:** 1 december 2026
- **Besluit:** `FormChart` heeft de eigenschap `pointsPerWin`, 2 of 3, met 3 als standaard (#1833).
  - De balk van een overwinning, de schaal (0, 1 en 2 of 3), de lijn, de zin eronder en de sleutel volgen haar.
  - `pointsOf` en `averagesOf` nemen hetzelfde getal, zodat een tabel naast de grafiek dezelfde punten geeft.
  - `FormTimeline` telt 3: hij staat over meer seizoenen.
- **Waarom:** tot en met 1994/95 gaf een overwinning 2 punten (zie _Een kaart over één seizoen telt de punten zoals dat seizoen ze telde_ in `site/`).
  Het designsysteem kent geen seizoenen, dus de pagina kiest.
- **Alternatieven:** een eigenschap `season` (dan moet het designsysteem de regel kennen); alleen de schaal aanpassen (de lijn en de sleutel tellen dan nog 3).
