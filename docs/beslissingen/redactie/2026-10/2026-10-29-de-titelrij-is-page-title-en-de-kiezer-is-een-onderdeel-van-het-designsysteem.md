# De titelrij is `Page.Title`, en de kiezer is een onderdeel van het designsysteem

- **Datum:** 29 oktober 2026
- **Besluit:** `Page.Title` is een rij voor de kop van een pagina met één bediening ernaast, die aan het einde staat: rechts naast de kop, en onder de kop (nog steeds rechts) als ze er niet naast passen.
  Het einde is de rand van de hoofdkolom en niet van de pagina: de titelrij zit in `intro` van `Page.Main`, en de zijbalk begint eronder.
  `SeasonPicker` is een component van het designsysteem, met de adressen van een seizoen (`seasonAddress`, `seasonFromSlug`, `seasonChoices` en `pickedAddress` in `src/seasons.ts`) in de site.
  Een pagina met een ander basisadres, zoals `/statistieken` na #431, geeft die adressen aan het component en zet een route naast de pagina die `pickedAddress` aanroept.
- **Waarom:** de kiezer hoort bij elke pagina met een seizoen, en het formulier, de uitleg en het toetsenbord moeten overal gelijk werken.
  De titelrij is een indeling van de pagina en geen eigenschap van de kiezer, dus een andere bediening kan er ook staan.
- **Alternatieven:** de kiezer in de site laten, naast de kop (dan bouwt elke pagina hem opnieuw).
  Een eigenschap `actions` op `Page.Main` (de kop staat in `intro`, en een eigenschap erbij maakt twee manieren om dezelfde plek te vullen).
- **Later:** zie _De openbare pagina's gebruiken het raster met benoemde gebieden_ in `site/` (12 november 2026): de kiezer staat niet meer in de titelrij maar in de werkbalk, `Page.Toolbar`, onder de kop.
- **Later:** zie _De werkbalk staat naast de kop, boven de tweede kolom_ in `site/` (16 november 2026): de werkbalk met de kiezer staat vanaf 52 rem naast de kop, in de tweede kolom, en niet meer onder de kop.
