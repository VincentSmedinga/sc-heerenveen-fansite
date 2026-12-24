# Een seizoen van het archief zonder pagina met wedstrijden is geen mislukking

- **Datum:** 24 november 2026
- **Besluit:** voor 1990/91 tot en met 2006/07 is een 404 op de pagina met wedstrijden een regel in het logboek, geen exitcode 1 (#1637).
  - **De regel:** `Matches <seizoen>: no matches page for this season, the matches come from the archive of the Fansite`.
    De run eindigt met 0 als er verder niets misgaat, en de samenvatting van `import:seasons` telt het seizoen als gelezen.
  - **Wat rood blijft:** een andere fout (geblokkeerd door `robots.txt`, een serverfout, een pagina die niet te lezen is) en een 404 voor een seizoen buiten dat bereik.
    De rest van de run (de uitslagen, het programma en de groepsfase) gaat door, en een fout in de groepsfase geeft nog steeds exitcode 1.
  - **Gezondheid:** de rij `match_imports` van zo'n seizoen telt het 404 nog als een mislukte run.
    Voor een seizoen dat voorbij is, zegt `import:status` daar niets over.
- **Waarom:** die pagina bestaat voor die seizoenen niet, en een run die altijd rood is, verbergt een echte fout.
- **Alternatieven:** de aanvraag voor die seizoenen overslaan (een pagina die later verschijnt wordt dan nooit gelezen); de run rood laten.
- **Later:** 1992/93 heeft sinds 30 november 2026 een pagina, die van de nacompetitie; zie _De nacompetitie van 1993 komt van haar eigen pagina op Wikipedia_.
