# De gegevens van de spelerspagina staan vijf minuten in het geheugen, met een grens van 100 spelers per lezing

- **Datum:** 22 december 2026
- **Besluit:** `loadPlayerPage` (alleen een gevonden speler), `loadPlayerSeasonFacts` en `loadAgainstMatches` bewaren wat ze lezen 5 minuten in het geheugen van het proces (`apps/site/src/player-cache.ts`, #2367).
  `loadPlayerSeasons` rekent uit die feiten en heeft geen eigen plek.
  Elke lezing bewaart hoogstens 100 spelers.
  Is het vol, dan gaat eerst wat verlopen is, en dan wat het langst niet is gevraagd.
  Een onbekend adres, een oude naam en een fout krijgen geen plek.
  De beoordelingen en de verhalen van supporters blijven niet bewaard, en Fans leest de speler elke keer opnieuw (`readPlayerPage`).
- **Waarom:** een weergave kostte 35 tot 58 opdrachten, elke keer, op een host met 20 verbindingen per gebruiker; een tweede kost er nu 5.
  De lijsten van de site staan al zo in het geheugen, met dezelfde duur.
  De grens is er omdat de gegevens van een speler met veel seizoenen groot zijn, en de app geen vast geheugen kent.
  De 100 zwaarste spelers samen kosten ongeveer 7 MB.
- **Alternatieven:** geen grens (het geheugen groeit met elke bezochte speler, tot meer dan 1100); een duur van 1 minuut (weinig kans op een treffer); één bundel per speler (een wijziging aan één onderdeel vergeet alles); `unstable_cache` of ISR (eerder afgewezen, en de import kan de site niet waarschuwen); `s-maxage` (eerder afgewezen); de beoordelingen en verhalen ook bewaren (een supporter ziet zijn eigen cijfer of verhaal dan pas na de duur).
