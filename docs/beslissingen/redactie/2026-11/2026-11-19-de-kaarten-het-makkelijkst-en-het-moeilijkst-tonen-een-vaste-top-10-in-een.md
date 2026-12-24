# De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 10 in één onderdeel, `RankingCard`

- **Datum:** 19 november 2026
- **Besluit:** beide kaarten tonen een vaste top 10 in één tabel, zonder knop, meldingsgebied of `Disclosure` (#1435).
  - **De lijst:** `topPointsPlaces` en `hardestPlaces` zijn 10 en `shownPlaces` is weg.
    Het bijschrift is "De eerste 10 clubs waartegen …".
    Het minimum blijft: een kaart toont een lijst bij minstens 10 clubs (`topPointsClubs`) met minstens 5 wedstrijden per club in de keuze, en anders een zin.
  - **Eén onderdeel:** `TopPointsCard` en `HardestCard` zijn één `RankingCard` met een prop `low` in `OpponentViews.tsx`.
    Ze deelden al `RankingPanel` en verschilden alleen in kop, anker, sleutel van de keuze en richting.
    Het uiterlijk en het gedrag zijn gelijk gebleven: dezelfde koppen en ankers (`het-makkelijkst`, `het-moeilijkst`), dezelfde volgorde en dezelfde keuze Alle, Thuis en Uit.
  - **`MoreRows` is weg** uit het designsysteem, met zijn verhaal, zijn tests en zijn export: niets anders gebruikte het.
- **Waarom:** de projecteigenaar vindt een top 25 niet zo nuttig als gedacht.
  Een lijst van tien past in de zijkolom zonder knop, werkt zonder JavaScript en blijft één lijst voor een schermlezer.
  Eén onderdeel haalt de herhaling tussen de twee kaarten weg.
- **Alternatieven:** terug naar een top 5 met de plaatsen 6 tot en met 10 achter een `Disclosure` (de opzet van #1416); `MoreRows` houden voor een volgende kaart; één kaart die beide lijsten toont (zichtbaar anders, met nieuwe koppen en ankers); twee onderdelen houden.
- **Later:** vervangt _De kaarten Het makkelijkst en Het moeilijkst tonen vijf clubs per druk, tot 25, en gaan dan terug naar de top 5_ (19 november 2026) en de top 5 uit _De kaarten Het makkelijkst en Het moeilijkst hebben een keuze Alle, Thuis en Uit en een top 5_ (19 november 2026).
- **Later:** vervangen door _De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 5_ (27 november 2026) in `site/`: de kaarten tonen vijf clubs.
  Het ene onderdeel `RankingCard` blijft, het minimum van 10 clubs is weg.
