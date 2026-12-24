# De kaart Gemiddeld resultaat toont de top 10 van clubs met minstens 5 wedstrijden en volgt de schakelaar

- **Datum:** 4 november 2026
- **Besluit:** de kaart "Gemiddeld resultaat" op Tegenstanders toont de tien clubs waartegen sc Heerenveen gemiddeld de meeste punten per wedstrijd haalt (#699).
  - **Het gemiddelde** zijn de punten die wij tegen een club haalden (3 per winst, 1 per gelijkspel, 0 per verlies, de beker meegeteld), gedeeld door de gespeelde wedstrijden tegen die club.
    Het is dezelfde regel als de kolom Punten in "Alle tegenstanders" (`pointsOf`), op één plek in de code.
  - **Het minimum** is 5 gespeelde wedstrijden, en de kaart zegt het in de regel onder de tabel, samen met waarop hij rust: "Gebaseerd op alle 30 gespeelde wedstrijden sinds 2020/21, tegen clubs met minstens 5 gespeelde wedstrijden".
  - **De volgorde** gaat van het hoogste gemiddelde naar het laagste.
    Bij gelijke gemiddelden gaat de club met de meeste wedstrijden voor, daarna beslist de naam.
    De volgorde rekent met de echte verhouding van punten en wedstrijden (kruislings vermenigvuldigd), niet met het afgeronde getal, en elke club heeft een eigen plaats van 1 tot en met 10.
  - **Voldoen minder dan tien clubs** aan het minimum, dan toont de kaart die clubs.
    Voldoet er geen één, dan staat er één zin, "Nog geen club met minstens 5 gespeelde wedstrijden.", en geen lege tabel.
    De kaart blijft altijd zichtbaar.
  - **De schakelaar** van de pagina beslist: standaard alle gespeelde wedstrijden, met `?competitie=eredivisie` alleen de Eredivisie, en de clublinks houden de keuze.
  - **"Gebaseerd op"** telt de gespeelde wedstrijden van de clubs die meedoen, niet die van alle clubs, in de vorm van `BasedOnSince` met het minimum erachter (`condition`).
    De kop is "Gemiddeld resultaat" (de projecteigenaar, 4 november 2026): de kop zegt niet hoeveel clubs erin staan, en de tabel en het bijschrift zeggen dat het de top 10 is.
- **Waarom:** de kaart staat naast "Alle tegenstanders" en moet met die tabel kloppen, dus dezelfde punten en dezelfde wedstrijden.
  Een club die we één of twee keer troffen (twee winsten is 3,00) zou zonder minimum bovenaan staan.
  Vergelijken op de echte verhouding voorkomt dat twee clubs met 2,38 in de verkeerde volgorde staan.
  De kaart zegt het minimum en waarop hij rust, volgens _Statistieken komen als kaarten op Wedstrijden, voor de Eredivisie, met "Gebaseerd op"_.
- **Nadeel:** de kaart volgt de schakelaar, terwijl sommige kaarten op Statistieken altijd de Eredivisie tellen.
  Met de keuze Eredivisie kunnen minder clubs het minimum halen dan met alle wedstrijden, dus de kaart kan dan een zin zijn.
  Het gemiddelde zegt niets over wanneer de wedstrijden waren.
- **Alternatieven:** het gemiddelde van de tegenstander (leest als "de lastigste tegenstanders" en kan met deze kaart verward worden); geen minimum (de lijst bestaat dan uit clubs die we één keer troffen); een minimum van 3 (de aantallen blijven klein); altijd de Eredivisie (de kaart zou bij de keuze "alles" afwijken van de tabel ernaast); sorteren op het afgeronde gemiddelde (twee clubs met "2,38" staan dan op toeval).
- **Later:** zie _Statistieken komen als kaarten op Wedstrijden, voor de Eredivisie, met "Gebaseerd op"_ (#397): deze kaart telt in "Gebaseerd op" alleen de wedstrijden van de clubs die meedoen, en volgt de schakelaar in plaats van altijd de Eredivisie te tellen.
- **Later:** zie _De kaart Het moeilijkst toont de vijf clubs met de minste punten, vanaf 10 clubs_ (9 november 2026): onder deze kaart staat sindsdien een tweede kaart met de andere kant van dezelfde lijst, en die komt er alleen als minstens 10 clubs aan het minimum voldoen.
- **Later:** zie _De kaarten Het makkelijkst en Het moeilijkst hebben een keuze Alle, Thuis en Uit en een top 5_ (19 november 2026): de kaart heet "Het makkelijkst", toont eerst vijf plaatsen met "Toon 5 meer" voor de rest, heeft een keuze Alle, Thuis en Uit, en toont ook met minder dan 10 clubs een zin in plaats van een tabel.
- **Later:** zie _Het minimum van Het makkelijkst en Het moeilijkst hangt af van de competitie_ in `site/` (1 december 2026): 5 wedstrijden geldt alleen nog bij Alles en bij de competitie, en de zin zonder tabel noemt het aantal van de keuze.
- **Later:** zie _Clubs met een gelijk gemiddelde of gelijke punten staan in de volgorde van de KNVB_ in `site/` (1 december 2026): bij gelijke gemiddelden beslissen niet meer de meeste wedstrijden.
  De regel onder de tabel zegt ook hoeveel clubs meetellen.
