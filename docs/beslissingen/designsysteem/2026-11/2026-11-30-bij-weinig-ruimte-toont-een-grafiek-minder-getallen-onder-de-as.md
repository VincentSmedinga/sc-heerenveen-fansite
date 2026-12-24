# Bij weinig ruimte toont een grafiek minder getallen onder de as

- **Datum:** 30 november 2026
- **Besluit:** raken getallen onder een as elkaar, dan toont de grafiek er minder (#1794).
  De getallen worden niet kleiner en niet schuin gezet.
- **Waarom:** de getallen blijven leesbaar, en de tabel of de tekst bij de grafiek noemt alles.
- **Alternatieven:** kleinere getallen (slecht leesbaar, en het werkt tegen de grotere tekst in); schuine getallen (lastiger te lezen); de grafiek zijwaarts laten schuiven.
- **Keuzes bij het bouwen** (10 december 2026):
  - De server schat de breedte van een tekst uit de tekens, met de breedtes van Atkinson Hyperlegible Next (`chart/text-width.ts`).
    De schatting telt de letterafstand mee die een lezer met WCAG 1.4.12 kan instellen, 0,12 em per teken, want de server weet niet of iemand dat doet.
    Tussen twee getallen blijft dan minstens 6 pixels.
  - Daardoor valt met gewone tekst soms een getal weg dat zonder die letterafstand nog net zou passen.
    Een voorbeeld is "Wanneer hij scoort" op de pagina van een speler: in een smalle kaart staat er om het andere kwartier een getal.
  - `BarChart` kent de breedtes 8, 12, 15, 18, 20, 24, 26, 32, 40 en 48 rem, elk met een container query.
    Rem volgt de tekstgrootte, dus bij tekst op 200 procent telt een grafiek als half zo breed.
    De stappen boven 26 rem zorgen dat een brede grafiek zijn getallen houdt; daar staan nu soms meer jaren dan eerst.
  - De getallen die de grafiek zelf kiest, de eerste en elke tiende, dunnen ook uit.
    Die om de vijf staan er pas vanaf de breedte waarop ze allemaal passen, en niet meer vast vanaf 24 rem.
  - De getallen boven de staven, zoals bij "Doelpunten in een wedstrijd", vallen allemaal tegelijk weg als ze niet naast elkaar passen.
    Om de andere zou de lezer doen denken dat een staaf geen waarde heeft; de tabel noemt ze allemaal.
  - De jaren onder "Resultaten sinds …" op de pagina van een club en de kwartieren onder "Wanneer hij scoort" zijn optioneel geworden.
