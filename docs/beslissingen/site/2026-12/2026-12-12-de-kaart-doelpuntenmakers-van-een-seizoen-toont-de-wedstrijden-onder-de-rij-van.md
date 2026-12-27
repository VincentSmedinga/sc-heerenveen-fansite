# De kaart Doelpuntenmakers van een seizoen toont de wedstrijden onder de rij van elke speler

- **Datum:** 12 december 2026
- **Besluit:** op de themapagina Doelpunten van Spelers heeft elke speler op de kaart Doelpuntenmakers een rij die opent (zie `TopScorersTable` in `docs/beslissingen/designsysteem/`).
  Eronder staan de gespeelde wedstrijden van het gekozen seizoen en de gekozen competitie waarin de speler scoorde, de nieuwste eerst.
  - **Gegevens:** `scorerMatchesOf` (`apps/site/src/scorer-matches.ts`) telt dezelfde doelpunten als `topScorersOf`: geen eigen doelpunt en geen doelpunt van de tegenstander.
    Elke regel heeft de dag, de korte wedstrijdregel en de minuten van de doelpunten van de speler.
    Een doelpunt zonder minuut geeft "minuut onbekend".
    **Later:** zie _Een doelpuntenmaker telt alleen doelpunten uit gespeelde wedstrijden met een uitslag_ (13 december 2026): een strafschop krijgt "str.", en "minuut onbekend" staat er alleen als geen doelpunt een minuut heeft of bij een strafschop zonder minuut.
  - **Link:** een wedstrijd met een eigen pagina is een link, naar dezelfde pagina als bij Records en Matchwinnaars.
    De adressen komen uit één keer lezen van de pagina's van het seizoen (`readSeasonReportHrefs`), die ook die twee kaarten gebruiken.
    Zonder pagina is de regel gewone tekst.
  - **Alleen deze kaart:** de korte top 5 op de pagina van een club, de kaart van alle seizoenen en de andere lijsten krijgen geen opengaande rijen.
- **Waarom:** wie de lijst bekijkt, wil vaak zien in welke wedstrijden iemand scoorde.
  De gegevens zijn er al, en de kaart blijft compact omdat de wedstrijden pas opengaan als je erom vraagt.
- **Alternatieven:** de wedstrijden op de pagina van de speler laten (een klik extra); de rijen ook op de kaart van alle seizoenen openen (honderden wedstrijden per speler, een andere keuze); een eigen lijst met wedstrijden onder de tabel.
- **Later:** zie _De pagina Matchwinnaars toont elke speler met zijn zeges, en de kaart linkt er altijd heen_ (13 december 2026, #2060): ook op de pagina Matchwinnaars gaan de rijen open.
  De rest van deze beslissing blijft gelden.
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ in `designsysteem/` (13 december 2026, #2087): elke wedstrijd is een item met de korte wedstrijdregel en daaronder de datum en per doelpunt de minuut en de stand.
  "minuut onbekend" staat er niet meer.
- **Later:** onder de wedstrijden staat sinds 24 december 2026 ook een link naar de pagina met al zijn doelpunten (#2525); zie _Elke soort lijst van een speler heeft een eigen pagina_.
- **Later:** die link vervalt weer; zie _De link "Alle doelpunten van …" onder de wedstrijden vervalt_ (27 december 2026).
