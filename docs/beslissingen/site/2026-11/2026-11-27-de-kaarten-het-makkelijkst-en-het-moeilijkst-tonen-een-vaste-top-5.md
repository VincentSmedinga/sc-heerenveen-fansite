# De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 5

- **Datum:** 27 november 2026
- **Besluit:** beide kaarten tonen een vaste top 5 in één tabel, zonder knop (#1706).
  `topPointsPlaces` en `hardestPlaces` zijn 5 en het bijschrift is "De eerste 5 clubs waartegen …".
  - **Geen minimum aantal clubs meer:** een kaart toont de clubs die meetellen, hoogstens vijf, ook als dat er minder dan tien zijn.
    `topPointsClubs` is weg.
    Een club telt nog steeds mee vanaf 5 gespeelde wedstrijden in de keuze.
  - **Geen enkele club:** dan staat er "Nog geen club met minstens 5 gespeelde wedstrijden." in plaats van een lege tabel.
  - **Op beide kaarten:** een club kan op allebei de kaarten staan.
- **Waarom:** de kaarten worden korter en de pagina blijft overzichtelijk.
  De projecteigenaar wil bij weinig clubs liever een tabel dan een zin.
- **Alternatieven:** de top 10 houden; het minimum van 10 clubs houden, zodat een club minder vaak op beide kaarten staat; ook zonder clubs een tabel tonen (een tabel zonder rijen).
- **Later:** vervangt de top 10 uit _De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 10 in één onderdeel, `RankingCard`_ (19 november 2026) in `redactie/`, en het minimum van 10 clubs daaruit.
- **Later:** zie _Het minimum van Het makkelijkst en Het moeilijkst hangt af van de competitie_ (1 december 2026): 5 wedstrijden geldt alleen nog bij Alles en bij de competitie, en de zin zonder tabel noemt het aantal van de keuze.
  De vaste top 5 blijft.
