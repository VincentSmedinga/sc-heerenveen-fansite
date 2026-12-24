# De rondes van de beker hebben één schrijfwijze, in woorden en in het enkelvoud

- **Datum:** 18 november 2026
- **Besluit:** de importer schrijft elke ronde van de KNVB Beker op één manier: `Eerste ronde`, `Tweede ronde`, `Derde ronde`, `Vierde ronde`, `Achtste finale`, `Kwartfinale`, `Halve finale` en `Finale`.
  `cupRoundName` in `read-wikipedia.ts` zet `3e ronde` en `Achtste finales` om, en de bekerpagina van 2008/09 en de Engelse seizoenspagina van 2009/10 gaan er ook doorheen.
  Een migratie (`0089_normalise_cup_round_names`) zet de rijen die er al zijn op dezelfde namen, zodat de volgende import ze vindt onder dezelfde sleutel (seizoen, competitie, ronde) en geen tweede rij maakt.
  Een kop die geen van deze is, blijft zoals hij is.
- **Waarom:** de pagina's van Wikipedia schrijven allebei de vormen, `3e ronde` naast `Derde ronde` en `Achtste finales` naast `Halve finale`, en de bezoeker zag ze zo door elkaar.
  Eén wedstrijd is één ronde, dus het enkelvoud, en de site kan een ronde zo ook herkennen (zie _Het bekerkaartje noemt de ronde van de uitschakeling_ in `site/`).
- **Alternatieven:** het meervoud van de kopjes houden; cijfers als `3e ronde`; de namen alleen in de site omzetten (dan staat de database nog steeds door elkaar).
- **Later:** vervangt de ronde `Halve finales` en `2e ronde` tot en met `4e ronde` in _De ronde is de kop boven de wedstrijd, en de versie van een pagina is de `Last-Modified`_: de kop boven de wedstrijd blijft de ronde, maar in deze schrijfwijze.
- **Later:** de oude seizoenen, 1990/91 tot en met 2006/07, die #1397 buiten zich hield, hebben sinds 2 december 2026 dezelfde namen; zie _De 58 bekerwedstrijden van de oude Fansite hebben hun ronde in een vaste lijst_ (#1866).
