# De kaarten Assists, Betrokken bij doelpunten, Invallers die scoorden en Minuten per doelpunt staan op Doelpunten, in twee gelijke kolommen

- **Datum:** 21 december 2026
- **Besluit:** de vier kaarten verhuizen van Speeltijd naar Doelpunten, voor een seizoen (niet bij alle seizoenen), met dezelfde regels, ankers, teksten en link naar de tabel met alle spelers (#2311).
  - **Twee gelijke kolommen, één onderwerp per kolom:** links de spelers op het witte vlak (Doelpuntenmakers, Assists, Betrokken bij doelpunten, Minuten per doelpunt), rechts de doelpunten zelf op het zachte vlak (Matchwinnaars, Records, Hattricks, Strafschoppen, Invallers die scoorden, Doelpunten per linie).
    Invallers die scoorden is een manier van scoren, dus staat bij Hattricks en Strafschoppen.
    Matchwinnaars en Records worden zacht, en `RankingCard` en `MatchWinnersCard` hebben daarvoor een prop `surface`.
    Het verschil van ongeveer 300 pixels tussen de kolommen in 2026/27 is aanvaard.
  - **De ankers verhuizen mee:** `#assists`, `#invallers-die-scoorden`, `#betrokken` en `#minuten-per-doelpunt` staan op Doelpunten en niet meer op Speeltijd, zonder alias en zonder doorverwijzing.
    `#assists` op Speeltijd opent de pagina bovenaan, zoals bij eerdere verhuizingen van kaarten.
  - **Alle seizoenen verandert niet:** `/spelers/doelpunten/alle` heeft de vier kaarten niet en leest de verslagen niet, want we kennen de opstellingen van een deel van de seizoenen en de lijst zou spelers overslaan.
  - **Doelpunten leest de verslagen** van het seizoen en de gekozen competitie, met hulpfuncties die Speeltijd deelt (`report-page-data.ts`).
    Kunnen ze niet gelezen worden, dan toont de pagina zich zoals zonder de kaarten, en de fout staat in het log: de kaarten zijn een extra.
  - **Op Speeltijd** blijven Minuten, Kaarten, Doelmannen, Negentig minuten, Starters en Finishers, in de volgorde van nu.
    De korte kaart Assists op `/spelers` linkt naar Doelpunten.
- **Waarom:** op Speeltijd was de zijkolom 1,9 keer zo lang als de brede kolom (4808 tegen 2491 pixels in 2026/27), en op Doelpunten viel de zijkolom 1052 pixels korter uit dan de brede.
  De kaarten gaan over doelpunten, dus wie ze zoekt, kijkt op Doelpunten.
  Twee gelijke kolommen laten elk onderwerp bij elkaar.
- **Alternatieven:** kolommen van 60 en 40 procent met Assists in de brede kolom (verschil van ongeveer 40 pixels, maar de doelpunten en de assists staan dan uit elkaar); alleen Assists en Betrokken bij doelpunten laten verhuizen; niets verplaatsen en alleen Speeltijd korter maken.
- **Later:** zie _De doelpuntenmakers van een seizoen tonen minuten per doelpunt in een kolom die te sorteren is_ (23 december 2026): Minuten per doelpunt is geen kaart meer, maar een kolom van Doelpuntenmakers, en het anker `#minuten-per-doelpunt` is weg.
- **Later:** zie _Per linie staat bij Wedstrijden › Doelpunten en niet bij Spelers_ (26 december 2026): Doelpunten per linie staat niet meer in de rechterkolom.
- **Later:** zie _Meerdere doelpunten en Strafschopnemers zijn twee kaarten_ (27 december 2026, `2026-12-27-meerdere-doelpunten-en-strafschopnemers-zijn-twee-kaarten.md`).
- **Later:** zie _Een seizoen zonder lijst met assists heeft geen kaart Assists_ (26 december 2026, #2707): de kaart Assists staat er alleen bij een seizoen met een lijst.
