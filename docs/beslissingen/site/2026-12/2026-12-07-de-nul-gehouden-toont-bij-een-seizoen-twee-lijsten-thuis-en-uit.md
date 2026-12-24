# De nul gehouden toont bij een seizoen twee lijsten, Thuis en Uit

- **Datum:** 7 december 2026
- **Besluit:** de grote kaart op Wedstrijden › Doelpunten en de kleine kaart op Spelers tonen bij een seizoen alle wedstrijden waarin we de nul hielden, in twee lijsten: Thuis en Uit (#2002).
  - **De lijsten:** elke lijst heeft de nieuwste wedstrijd bovenaan.
    Een regel heeft de tegenstander en de uitslag, de thuisclub eerst, en eronder klein en grijs de competitie en de ronde.
  - **Wat vervalt:** bij een seizoen de link naar Zoeken, de knop "Laad 5 meer" met `?nul=` en de ankers `nul-1`, `nul-2` enzovoort.
    Op de kleine kaart vervallen de zin over de laatste keer en de link naar de grote kaart.
  - **Bij alle seizoenen** blijft de grote kaart zoals ze was: het aantal, de zin over 0–0 en de link naar Zoeken.
  - **Eén stuk code:** beide kaarten gebruiken `CleanSheetLists`, gemaakt met `CardColumns`, `Card`, `Heading`, `List`, `Link` en `Text` uit het designsysteem, zonder nieuw onderdeel.
  - **Het uiterlijk:** elke wedstrijd heeft een dunne lijn erboven, zonder opsommingsteken en zonder extra ruimte (`List` met `lines`).
    Thuis en Uit staan naast elkaar, ook in de smalle kaart op Spelers en op een telefoon (`CardColumns` met `compact`).
    Alleen bij grote tekst staan ze onder elkaar.
    De projecteigenaar koos dat bij de review: zo leest het rijtje als de tabellen van Hoe de wedstrijden verlopen.
    De twee eigenschappen zijn nieuw in het designsysteem (zie _Een lijst kan lijnen hebben, en twee korte delen staan ook smal naast elkaar_ in `designsysteem/`).
- **Waarom:** thuis en uit apart zegt meer dan één lijst.
  Een seizoen heeft hoogstens zo'n twaalf wedstrijden per kant, dus de hele lijst past.
- **Alternatieven:** echte tabellen met kolomkoppen (een tweede regel onder een link past niet in een cel); lijsten met opsommingstekens en ruimte tussen de wedstrijden, die alleen in een brede kaart naast elkaar staan (minder rustig, en op Spelers altijd onder elkaar); vijf per kant op de kleine kaart, met de link naar de grote kaart; lijsten ook bij alle seizoenen (honderden regels).
- **Keuzes bij het bouwen:**
  - De grijze regel noemt de competitie ook als de schakelaar één competitie kiest, zoals de beschrijving van het issue zegt.
  - "n.v." en "n.s." staan er zoals bij `Match`, maar zonder `abbr`: de site schrijft geen HTML-elementen buiten het designsysteem.
    Daarom staat er onder de lijsten een regel met de volle woorden, zoals `MatchLegend` doet, als een wedstrijd ze gebruikt.
  - De adressen van de pagina's leest de pagina met `getReportAddresses`.
    Lukt dat niet, dan staan de regels er zonder links en komt de fout in het log.
- **Later:** zie _Een wedstrijd op neutraal terrein telt bij geen van beide_ (17 december 2026) in `site/`: een wedstrijd op neutraal terrein staat in geen van beide lijsten.
