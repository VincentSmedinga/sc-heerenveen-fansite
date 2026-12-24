# Een wedstrijd die nooit meer wordt gespeeld heeft een eigen status, `cancelled`, en de importer bepaalt dat per seizoen dat voorbij is

- **Datum:** 3 november 2026
- **Besluit:** `matches.status` krijgt de waarde `cancelled`, op de site "Geannuleerd".
  De importer zet een wedstrijd van sc Heerenveen op `cancelled` als `pnpm import:season` hem na het lezen van een seizoen dat voorbij is nog als `postponed` ziet: de score zegt `Uitgesteld` of `Afgelast` en geen blok onder `Inhaalronde` met een score heeft hem vervangen.
  In het lopende seizoen blijft zo'n wedstrijd `postponed`.
  Een geannuleerde wedstrijd blijft in de lijst van zijn seizoen en staat in Uitslagen, niet in Programma; hij telt nergens als gespeeld en krijgt geen reden.
  - **Waar de regel zit:** in `import-matches.ts` (`cancelledOf`), na het lezen van de pagina's en vóór het opslaan, en alleen voor een seizoen dat voorbij is (`isPastSeason`).
    De uurlijkse import leest alleen het lopende seizoen, dus die verandert niet.
  - **Een tweede lezing:** een wedstrijd die al als `postponed` is bewaard, wordt bij de volgende lezing van het seizoen `cancelled`.
    De wijziging gaat door het oordeel van `classify-change.ts` als een wijziging van de datum van een wedstrijd zonder uitslag: nieuw, dus overgenomen.
  - **Wat het raakt:** de regel kijkt naar het seizoen en niet naar de competitie, dus ook een bekerwedstrijd of een wedstrijd van een andere competitie die nooit is gespeeld, wordt `cancelled`.
    De CHECK-regels van `matches` laten een geannuleerde wedstrijd zonder doelpunten, verlenging, strafschoppen en toeschouwers toe en eisen dat ook; ze zijn daarvoor niet veranderd, want ze vragen alleen om `played`.
  - **Relevantie:** `relevance.ts` telt een geannuleerde wedstrijd niet mee, zoals een uitgestelde.
- **Waarom:** de pagina van 2019/20 schrijft `Afgelast` bij 76 wedstrijden, ook bij die door het weer zijn uitgesteld en later zijn gespeeld, dus het woord zegt niet of de wedstrijd nog komt.
  Dat weten we pas als het seizoen voorbij is.
  Een eigen status laat Programma, de pagina van een tegenstander en de cijfers het verschil maken zonder dat elke plek een seizoen hoeft te kennen.
  "Uitgesteld" voor wedstrijden die nooit meer komen, is voor een supporter misleidend.
- **Alternatieven:** alleen een ander woord op de site voor dezelfde status `postponed` (geen migratie, maar de wedstrijden blijven in het programma staan en tellen als nog komend); een lijst met seizoenen in de importer (`2019/20` is geannuleerd; uitgeschreven, maar elk nieuw geval vraagt een codewijziging); de wedstrijden verbergen (een gat in speelronde 27 tot en met 34 zonder uitleg); een vaste reden als tekst bij de wedstrijd (een claim die wij zelf doen, naast de pagina).
