# Een pagina die veel leest, stelt een vast aantal queries tegelijk

- **Datum:** 22 december 2026
- **Besluit:** een pagina mag niet meer queries tegelijk stellen naarmate er meer gegevens zijn (#2406).
  - **Verslagen samen:** de lijst van verslagen om na te kijken (`listReportsToCheck`), de punten en de stand van Fjouwer en de viertallen van een fan lezen hun verslagen met `readStoredReports` in `@fansite/db`, met een vast aantal queries.
    Bij Fjouwer komen de wedstrijden waarnaar tegelijk gevraagd wordt samen in één lezing, en elke wedstrijd houdt zijn eigen plek in de cache.
  - **Seizoenen na elkaar:** het zoeken naar wedstrijden en de pagina van een speler lezen de adressen van de wedstrijden met `getReportAddressesInTurn`, één seizoen tegelijk, ook over bezoeken heen.
- **Waarom:** de site heeft per appproces 2 verbindingen en laat hoogstens 50 queries wachten (zie _Een pagina faalt snel_).
  Verslag voor verslag of seizoen voor seizoen tegelijk lezen ging daar met de gegevens van nu overheen, en de pagina toonde een foutpagina.
- **Alternatieven:** verslagen één voor één lezen (past in de wachtrij, maar houdt de honderden queries; met 8 milliseconden vertraging per query duurde de startpagina van het beheer dan 5,7 seconden); een ruimere wachtrij (het aantal queries groeit mee); meer verbindingen (de host staat er 20 toe).
- **Keuze bij het bouwen:** de rij van de seizoenen geldt voor het hele appproces, niet per bezoek, want twee bezoeken tegelijk zouden anders samen over de grens kunnen gaan.
  Een bezoek waarvan de seizoenen al in het geheugen staan, wacht daardoor wel op het seizoen dat een ander bezoek net leest.
