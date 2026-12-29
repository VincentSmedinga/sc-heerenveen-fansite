# De pagina bestaat ook voor een verslag dat nog niet klaar is, met de melding "We vullen dit verslag nog in"

- **Datum:** 7 november 2026
- **Besluit:** de pagina van een wedstrijd bestaat voor elke gespeelde wedstrijd waarvan een verslag is begonnen, ook als het niet klaar is (#857).
  Een wedstrijd zonder verslag houdt geen pagina en geen link, zoals nu.
  Wat in het verslag staat, tonen we zoals het is; wat ontbreekt, laten we weg zonder lege plekken of nullen.
  - **De melding** staat boven op de pagina, boven de kop: "We vullen dit verslag nog in."
    Daarachter staat een zin die zegt dat de opstelling, de wissels of de gebeurtenissen nog kunnen ontbreken of veranderen.
    Ze staat in tekst, niet alleen in kleur of een pictogram, en is geen `status` (de pagina laadt er al mee).
    Ze verdwijnt zodra het verslag klaar is.
  - **Wanneer een verslag niet klaar telt:** bij de status `bezig`, en bij een verslag dat `klaar` was maar de regels van het verslag niet meer volgt, bijvoorbeeld nadat de import de uitslag veranderde.
  - **Wedstrijden en Uitslagen linken** naar de pagina zodra die bestaat, met dezelfde link "Het verslag" als bij een klaar verslag.
  - **Zoekmachines:** de pagina van een verslag dat niet klaar is, heeft `noindex`, staat niet in de sitemap en heeft een beschrijving die niets beweert over wat ontbreekt: "Wat we tot nu toe hebben van het verslag van ...: de uitslag was ...".
    De titel is die van een klaar verslag, want de uitslag staat vast.
  - **De cijfers** van de spelers en van het seizoen (#832) tellen alleen klare verslagen, zoals nu.
  - **Het voorbeeld in het beheer** (#851) toont dezelfde melding zolang de status van het formulier Bezig is.
- **Waarom:** de projecteigenaar wil een wedstrijd al kunnen openen terwijl het verslag wordt ingevuld; de pagina laat zien wat er is en zegt dat de rest nog komt.
- **Alternatieven:** de pagina pas tonen bij een klaar verslag (zo was het); de melding alleen bij de status `bezig` (een verslag dat niet meer klopt heeft dan een pagina die iets stelt wat niet zeker is).
- **Keuzes bij het bouwen** (7 november 2026):
  - **De lezers:** `listReportedMatches` en `findReportedMatch` geven een verslag met elke status, met de status in `stored.report.status`, en `isCompleteReport` in `src/report-data.ts` beslist of het klaar is en klopt.
  - **De gegevens:** `MatchPageData` heeft `complete`, en `MatchPageHeader` zet de melding boven de kaart van de kop, voor de pagina en voor het voorbeeld.
    Een rugnummer dat twee keer staat in een verslag dat nog wordt ingevuld, staat één keer op het veld.
    De balk Wedstrijdverloop staat er bij een klaar verslag altijd, en bij een verslag dat nog wordt ingevuld alleen als de doelpunten van het verslag optellen tot de uitslag: zo'n verslag kan minder doelpunten hebben, en een balk met 0–0 boven een wedstrijd die 2–0 eindigde, zou iets onwaars zeggen.
  - **De controle in de browser:** `pnpm test:a11y` heeft een verzonnen verslag dat `bezig` is (`e2e/incomplete-report.ts`), dat de controles voor het eerste testen in de database zetten en daarna weghalen, omdat een verslag dat `bezig` is de links op andere pagina's verandert.
- **Later:** vervangt _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_ (7 november 2026) waar die zegt dat de pagina alleen voor een klaar verslag bestaat: het adres, de `slug` en de sitemap voor klare verslagen blijven.
- **Later:** zie _Een wedstrijd die nog wordt gespeeld heeft een pagina met "Live" en een knop voor het einde_ (8 november 2026): de pagina bestaat ook voor een wedstrijd die nog `scheduled` is, vanaf zijn dag.
  Zijn titel en beschrijving noemen dan geen stand, want die verandert; alleen de titel "... 2–1 ..." van een wedstrijd met een uitslag blijft zoals hij was.
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".
- **Later:** zie _Een wedstrijd van de uitslagenlijst zonder verslag heeft een pagina met zijn bronnen_ (27 december 2026): die wedstrijden houden een pagina.
- **Later:** zie _Elke gespeelde wedstrijd zonder verslag heeft een kleine pagina_ (27 december 2026, #2744): een wedstrijd zonder verslag heeft nu wel een pagina en een link.
- **Later:** sinds 29 december 2026 begint de melding met "We vullen de gegevens van deze wedstrijd nog aan.", omdat daaronder de kaart Verslag kan staan (#2892).
