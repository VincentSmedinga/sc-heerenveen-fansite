# De kaart Doelpunten per kwartier telt de doelpunten van de wedstrijden met bekende minuten

- **Datum:** 26 oktober 2026
- **Besluit:** `/wedstrijden` krijgt in de hoofdkolom, onder het programma, een kaart "Doelpunten per kwartier" met twee diagrammen, voor en tegen, elk in zes plakken: de kwartieren van een wedstrijd.
  De cijfers staan ook als tabel, en onder de tabel staat op hoeveel van de gespeelde wedstrijden de telling is gebaseerd.
  Ging een wedstrijd in de telling naar de verlenging, dan staat daar ook dat de verlenging buiten de telling blijft; anders staat die zin er niet.
- **Waarom:** een taart toont maar één reeks, dus voor en tegen vragen twee taarten.
  De verlenging komt alleen in bekerwedstrijden voor en zou een kwartier erbij maken dat de meeste wedstrijden niet hebben.
  De tabel is er voor wie een diagram niet kan zien en voor wie liever getallen leest.
- **Hoe:** `goalsPerQuarter` in `src/matches.ts` telt de doelpunten uit de wedstrijden die de pagina al heeft, dus er komt geen vraag bij.
  - De kwartieren zijn de minuten 1 tot en met 15, 16 tot en met 30, 31 tot en met 45, 46 tot en met 60, 61 tot en met 75 en 76 tot en met 90.
  - Een doelpunt in blessuretijd heeft de minuut van het laatste volle kwartier (45+1 is minuut 45, 90+3 is minuut 90) en telt dus bij het kwartier ervoor: `stoppage_minutes` doet niet mee.
  - Een doelpunt na minuut 90 is een doelpunt in de verlenging en telt niet mee, ook niet in de blessuretijd van de verlenging.
    Een doelpunt met minuut 0 bestaat niet in een wedstrijd en telt ook niet mee.
  - Een doelpunt telt voor de club die ervan profiteert, zoals `ours` al regelt: een eigen doelpunt van een tegenstander is een doelpunt voor ons, en een eigen doelpunt van ons een tegendoelpunt.
  - Een gespeelde wedstrijd met een uitslag telt mee als hij minstens één doelpunt in `match_goals` heeft, of als hij eindigde in 0–0.
    Een wedstrijd met een uitslag en zonder doelpunten in de gegevens heeft geen minuten: de pagina noemde de doelpuntenmakers niet, of ze pasten niet bij de uitslag (zie _Een doelpunt dat niet bij de uitslag past, wordt niet getoond_).
    Die wedstrijd blijft erbuiten, en de tekst onder de tabel zegt het: "Gebaseerd op 8 van de 10 gespeelde wedstrijden", of "alle 10 gespeelde wedstrijden", of "1 gespeelde wedstrijd".
    Dat is dezelfde regel als de lijn onder de topscorers, met één verschil: de topscorers rekenen een wedstrijd zonder doelpunt van ons als compleet, maar een wedstrijd die we met 0–2 verloren heeft hier wel minuten nodig, want de tegendoelpunten zijn de helft van de kaart.
  - De kaart telt de competitie en de beker samen.
  - Zonder één doelpunt met een minuut staat er een zin in plaats van de diagrammen.
    De zin zegt dat we nog geen doelpunten met een minuut hebben, en vraagt de lezer later terug te komen.
  - De diagrammen zijn verborgen voor hulpsoftware en de tabel is het tekstalternatief, met een bijschrift dat alleen een schermlezer krijgt.
    De diagrammen zelf zijn `DonutChart` (zie _Een donutdiagram is een eigen onderdeel in SVG, met een positieve en een negatieve kleur_).
  - De kop heeft het anker `doelpunten-per-kwartier`, dat in `src/anchors.ts` staat.
- **Later:** zie _Late doelpunten en doelpunten in blessuretijd staan onder Doelpunten per kwartier_ in `site/` (6 november 2026): twee regels onder de tabel tellen de blessuretijd en de verlenging wel, en de zin over de verlenging zegt dat.
- **Aangevuld op 26 oktober 2026, op verzoek van de projecteigenaar:** de zin "Doelpunten in de verlenging tellen niet mee." staat er alleen als ze iets zegt.
  `goalsPerQuarter` geeft daarvoor `extraTime`: waar als minstens één wedstrijd in de telling `extra_time` heeft.
  Een wedstrijd buiten de telling, zonder doelpunten of niet gespeeld, telt daarvoor niet mee.
- **Alternatieven:** één diagram met twee ringen (compact, maar moeilijker te lezen); staafjes in plaats van een taart (leesbaarder, maar de projecteigenaar vroeg om een taart); de verlenging als aparte plakken; de wedstrijden zonder bekende doelpunten meetellen met nul doelpunten (de telling lijkt dan completer dan ze is).
- **Later:** zie _Op /wedstrijden hebben de kaarten met cijfers een zacht en een warm vlak, en de uitslagen staan in de hoofdkolom_.
  De kaart staat in de zijbalk, na De nul gehouden, en heeft een warm vlak; de telling blijft.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de kaart en zijn anker `doelpunten-per-kwartier` staan straks op `/statistieken`.
- **Later:** sinds 30 november 2026 vraagt alleen het lopende seizoen de lezer later terug te komen.
  Een seizoen dat voorbij is zegt "Van dit seizoen kennen we geen doelpunten met een minuut." (#1783).
  Zie _Een seizoen in de Eerste divisie telt en heet Eerste divisie_ in `site/`.
- **Later:** zie _Een wedstrijd telt in Doelpunten per kwartier pas als van elk doelpunt de minuut bekend is_ (30 november 2026): één doelpunt in `match_goals` is niet meer genoeg, en de zin "geen doelpunten met een minuut" staat er alleen als geen enkel doelpunt een minuut heeft.
- **Later:** sinds 1 december 2026 noemt de zin het seizoen: "Van 2007/08 kennen we geen doelpunten met een minuut." (#1835); zie _Elke tekst van een afgelopen seizoen noemt dat seizoen_ in `site/`.
- **Later:** de kaart is sinds 25 december 2026 sterk, niet warm of wit (#2597; zie _De kaarten die de regel voor warm en sterk duidelijk breken, krijgen nu hun vlak_ in `designsysteem/`).
- **Later:** zie _Doelpunten per kwartier toont voor en tegen als staven naast elkaar_ in `site/` (25 december 2026).
  De kaart heeft geen taartdiagrammen meer; de telling blijft.
