# Ook de pagina van een club en de eerdere ontmoetingen van een Voorbeschouwing linken naar de wedstrijd

- **Datum:** 16 november 2026
- **Besluit:** de lijst met wedstrijden op de pagina van een club in Tegenstanders en de eerdere ontmoetingen op de pagina van een Voorbeschouwing hebben de regel met de twee clubs als link naar de pagina van de wedstrijd, als die er is (#1332).
  `getMatchPages` in `report-data.ts` geeft die pagina's voor een lijst die over seizoenen loopt, met één sleutel per wedstrijd: het seizoen, de competitie en de ronde (`matchPageKey` in `match-pages.ts`).
  Het leest elk seizoen één keer, uit dezelfde bewaarde lezingen als de lijsten van één seizoen, en gebruikt `getReportAddresses`, `getPreviewAddresses` en `getLiveReports`, dus er is geen tweede regel voor welke wedstrijd een pagina heeft: `getPreviewMatches` blijft die ene regel.
  De pagina van een club vraagt alleen de wedstrijden van de pagina die je ziet, en een seizoen dat niet te lezen is, staat zonder links in de lijst en in het log.
- **Waarom:** dezelfde regel ziet er overal hetzelfde uit en doet overal hetzelfde.
- **Alternatieven:** alleen de plekken die nu al een link hebben; een eigen lezing per wedstrijd (dubbel werk naast de lijsten van een seizoen).
- **Later:** zie _`Match` als de wedstrijd het onderwerp is, `ShortMatch` als hij zegt waar iets vandaan komt_ (28 december 2026): de eerdere ontmoetingen van een Voorbeschouwing zijn een `ShortMatch`, en de hele regel is de link.
- **Later:** zie _De Voorbeschouwing toont de kleine kaart Onderling, met alle duels_ (29 december 2026): de Voorbeschouwing toont geen eerdere ontmoetingen meer.
