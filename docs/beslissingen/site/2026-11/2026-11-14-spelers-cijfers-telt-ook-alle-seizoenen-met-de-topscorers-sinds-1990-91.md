# Spelers · Cijfers telt ook alle seizoenen, met de topscorers sinds 1990/91

- **Datum:** 14 november 2026
- **Besluit:** `/spelers/cijfers/alle` toont de cijfers van de spelers over alle seizoenen sinds 1990/91 (#1219, onderdeel van #1207).
  De seizoenskiezer heeft "Alle seizoenen" als eerste keuze, op `/spelers/cijfers` en op elk seizoen eronder; de keuze van competitie werkt ook bij alle seizoenen.
  - **De kaarten:** de witte hoofdkolom heeft "Topscorers sinds 1990/91": de eerste tien plaatsen met de plek, de speler (een link), de jaren bij de club en de doelpunten, en een `Disclosure` "Toon de top 25" met de plaatsen 11 tot en met 25.
    Spelers met evenveel doelpunten delen een plek, en een gedeelde plek staat in één deel: de tiende plek splitst nooit over de twee tabellen.
    De balken van het tweede deel zijn een aandeel van de topscorer van de hele lijst (`scaleTo` van `TopScorersTable`), zodat ze even lang zijn als bij de eerste tien.
    Onder de kaart staat "Van <aantal> wedstrijden kennen we de doelpuntenmakers niet", voor de gespeelde wedstrijden met een doelpunt van ons en geen doelpuntenmakers.
    De zijkolom heeft "Hattricks" (de spelers met de meeste, de eerste vijf plaatsen, en een `Disclosure` met elke hattrick: de speler, de dag en de wedstrijd) en "Strafschoppen benut" (de eerste vijf plaatsen, met het totaal eronder).
    Daaronder staat de zin die zegt waarom er geen lijst aller tijden van wedstrijden, minuten en assists is, en de bronvermelding als laatste.
  - **De jaren bij de club** komen uit de rijen van de selectie (`players.person_id`): van het begin van het eerste seizoen tot het einde van het laatste, dus `2012/13` en `2013/14` zijn `2012–2014`.
    Een speler zonder persoon heeft geen seizoenen en toont een streepje.
    Het zijn de seizoenen in de selectie, niet de seizoenen waarin hij scoorde.
  - **Hattricks:** drie doelpunten of meer van één speler in één wedstrijd; een strafschop telt mee, een eigen doelpunt voor niemand.
    De wedstrijd is een link als ze een pagina heeft, en dat zijn alleen de seizoenen met een verslag (`getReportAddresses`), dus de pagina vraagt alleen die seizoenen op.
    De lijst begint bij de nieuwste.
    Een wedstrijd waarvan we de doelpunten niet kennen, telt niet mee (zoals bij Bijzondere doelpunten).
  - **De zin onder de zijkolom** komt uit de gegevens: de seizoenen met een verslag dat klaar is (`listReportSeasons`), als aaneengesloten stukken, en een stuk dat het lopende seizoen haalt is "vanaf".
    Nu staat er "van 1992/93 tot en met 2005/06 en vanaf 2026/27", en bij elk nieuw verslag past de zin zich aan.
  - **Een kaart zonder inhoud staat er niet:** zonder hattricks of strafschoppen in de gekozen competitie ontbreken die kaarten, en de balk "Op deze pagina:" linkt er dan niet naar.
    Zonder doelpuntenmakers staat er een zin in plaats van de kaart.
  - **Tabelkolommen:** `H hattricks` en `S strafschoppen` staan nu in `tableColumns`.
    `P` was al punten, dus de strafschoppen hebben de `S`.
  - **Anker en adres:** het anker is `#topscorers-sinds-1990-91`, want een anker volgt de titel; `#sinds-1990-91` komt niet terug.
    `alle` is geen seizoen: `seasonFromSlug` leest het niet, en `/spelers/cijfers/alle` heeft een eigen balk.
  - **Eén hulp voor beide pagina's Cijfers:** `seasonChoicesWithAll`, `allSeasonsAddress` en `allSeasons` bij `pickedAddress` en `pickedSeasonResponse` staan in `seasons.ts` en `season-page.ts`, zodat Wedstrijden · Cijfers (#1211) dezelfde keuze en hetzelfde adres kan gebruiken.
    Met minder dan twee seizoenen heeft de kiezer geen "Alle seizoenen": dan is alles één seizoen, en de kiezer blijft weg zoals eerst.
  - **Snelheid:** de telling over alle wedstrijden duurt ongeveer 1,6 ms voor 1385 wedstrijden; de query (`getAllTimeMatches`) wordt een uur bewaard, net als de seizoenen per persoon.
- **Waarom:** de pagina van een seizoen liet de ranglijst aller tijden niet zien, terwijl we sinds 1990/91 alle doelpunten kennen.
  Twee bereiken per pagina zijn in één keer te begrijpen (zie #1207).
  We kennen de opstellingen maar van een deel van de seizoenen, dus lijsten aller tijden van wedstrijden, minuten en assists zouden spelers overslaan (zie _Geen lijst aller tijden van wedstrijden, minuten, assists en kaarten per speler_).
- **Nadeel:** de jaren bij de club zijn de seizoenen in de selectie en kunnen langer zijn dan de jaren waarin een speler scoorde; een speler zonder persoon in de gegevens heeft er geen.
- **Alternatieven:** de jaren van de eerste tot de laatste doelpunten (zegt niets over zijn tijd bij de club); een tabel met de top 25 in de `Disclosure`, ook de eerste tien (dubbel); een eigen pagina Records.
- **Later:** zie _De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij_ (26 november 2026): de plaatsen 11 tot en met 25 staan niet meer in een tweede tabel onder een `Disclosure`, maar in dezelfde tabel achter de knop "Toon de top 25".
  De hattricks houden hun `Disclosure`.
- **Later:** zie _Bijzondere doelpunten is gesplitst, zodat elke kaart bij een seizoen en bij alle seizoenen bestaat_ (2 december 2026): Hattricks en Strafschoppen staan op Doelpunten van Spelers, bij een seizoen en bij alle seizoenen.
  De kaart heet daar Strafschoppen in plaats van Strafschoppen benut, en toont onder de top 5 een zin met het aandeel van onze doelpunten dat een strafschop was.
  Op `/spelers/cijfers/alle` blijven de kaarten tot #1890 zoals ze waren.
- **Later:** zie _Alles onder `/spelers/cijfers` vervalt, zonder omleiding_ (2 december 2026): `/spelers/cijfers/alle` bestaat niet meer (#1885, #1890).
  De topscorers sinds 1990/91 staan in de kaart Doelpuntenmakers op `/spelers/doelpunten/alle`.
- **Later:** zie _De pagina Hattricks toont elke hattrick, en de kaart linkt er altijd heen_ (13 december 2026, #2059): de kaart Hattricks heeft geen `Disclosure` meer.
  Elke hattrick staat op `/spelers/doelpunten/alle/hattricks`, en de kaart linkt daarheen.
- **Later:** zie _Een lijstpagina heeft het adres van haar thema met één Nederlands woord, ook als ze alle seizoenen telt_ (13 december 2026, #2076): de pagina staat op `/spelers/doelpunten/hattricks`.
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
- **Later:** zie _Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin_ (25 december 2026, #2611): dat geldt ook voor de top 5 van de strafschoppen.
- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ in `designsysteem/` (26 december 2026, #2650): een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
- **Later:** zie _Elke gespeelde wedstrijd zonder verslag heeft een kleine pagina_ (27 december 2026, #2744): elke gespeelde wedstrijd heeft een pagina, ook in een seizoen zonder verslag.
