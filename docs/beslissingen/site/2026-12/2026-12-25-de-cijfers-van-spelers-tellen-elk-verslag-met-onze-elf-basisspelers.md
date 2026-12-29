# De cijfers van spelers tellen elk verslag met onze elf basisspelers

- **Datum:** 25 december 2026
- **Besluit:** een wedstrijd telt voor de cijfers van onze spelers als hij gespeeld is en het verslag precies elf basisspelers van ons heeft (#2574).
  Het verslag mag af zijn (`klaar`) of niet (`bezig`).
  De regel staat op één plek, `countsForPlayers` in `packages/db/src/counted-reports.ts`.
  Ze geldt voor wedstrijden, minuten, basisplaatsen, invalbeurten, wissels, doelpunten en assists uit het verslag, kaarten en de nul, en voor de adressen in de sitemap en de links naar een seizoen met opstellingen.
  Een verslag met minder of meer basisspelers van ons telt nergens.
  - **Dit blijft zoals het is:** de pagina van een wedstrijd, de ruststand, de formaties van de ploeg, de cijfers van spelers van de tegenstander, de spellen van Fans, het beheer en de controle tegen Wikipedia.
- **Waarom:** een verslag is meestal niet af door een fout bij de tegenstander.
  Onze opstelling, wissels en kaarten kloppen dan.
  Zonder deze wedstrijden zijn de cijfers te laag, en tonen twee pagina's verschillende getallen voor dezelfde speler.
- **Ook:** een wedstrijd telt zodra hij gespeeld is, ook als de redactie het verslag nog invult.
  Tot het af is, kan een wissel of doelpunt even ontbreken.
- **Alternatieven:** alleen verslagen die af zijn (minder wedstrijden, en de minuten van een heel seizoen vallen weg); elk verslag verbeteren tot het af is (bij de tegenstander ontbreken vaak de gegevens); een verslag met fouten aan onze kant uitsluiten (vraagt een tweede soort "af", voor vijf wedstrijden).
- **Later:** zie _Met opstellingen van een deel van de wedstrijden tellen doelpunten en kaarten elke wedstrijd_ (29 december 2026, #2834): in zo'n keuze tellen de kaarten van een verslag zonder precies elf basisspelers wel mee; de andere cijfers niet.
