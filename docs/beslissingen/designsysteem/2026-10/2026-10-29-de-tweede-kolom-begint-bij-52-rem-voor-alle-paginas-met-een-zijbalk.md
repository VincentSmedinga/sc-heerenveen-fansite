# De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk

- **Datum:** 29 oktober 2026
- **Besluit:** `Page.Body` heeft twee kolommen vanaf 52 rem (832 pixels) in plaats van 56 rem, voor een gewone en een brede zijbalk.
  De balk "Op deze pagina:" verdwijnt op dezelfde grens.
  De grens is een breedte in rem, geen oriëntatie of hoogte.
- **Waarom:** de kolommen passen al vanaf 52 rem (24 + 24 + 2 rem voor de sporen en 2 rem voor de marges), en de grens van 56 rem liet de meeste telefoons in liggende stand in één kolom: 844 tot 874 pixels voor de meeste modellen, 896 en meer alleen voor de grootste.
  Eén grens voor alle pagina's houdt de site voorspelbaar, en de balk en de kolommen wisselen op hetzelfde moment.
  Een breedte in rem zorgt dat inzoomen en tekstvergroting op een liggend scherm weer één kolom geven (WCAG 1.4.10).
- **Hoe:** het getal staat als `52rem` in `page.css` (drie keer, in de media queries van de sporen en van de gebieden), in `shortcuts.css` (de balk en de ruimte voor het scrollen) en in `barWidths` in `followPage.ts`.
  Een media query kan geen custom property gebruiken, dus `page-css.test.ts`, `shortcuts-css.test.ts`, `followPage.test.ts` en de e2e-test van de balk (op 831 en 832 pixels) controleren dat ze gelijk blijven.
  De sporen krimpen van 66 rem tot 52 rem: bij 52 rem is er 48 rem voor de sporen (50 rem na de marges, minus 2 rem ertussen).
  De marge is zo breed als de inkeping van het apparaat (`env(safe-area-inset-left)` en `env(safe-area-inset-right)`), en een media query kan die niet lezen.
  Een telefoon in liggende stand heeft er 47 tot 62 pixels (tot 3,875 rem) aan elke kant, dus bij 52 rem blijft 42,25 rem voor de sporen.
  Een gewone zijbalk heeft minstens 24 + 16 rem nodig, en past.
  Een brede zijbalk had 24 + 24 rem nodig en paste niet: op 844 pixels met een inkeping van 47 pixels liep het raster 50 pixels over.
  De sporen van een brede zijbalk krimpen daarom tot 20 rem in plaats van 24 rem, 40 rem samen.
  De reviewer vond dit, want Chromium heeft geen inkeping en de meting zag het niet.
  Met een nagebootste inkeping (47 pixels op 844 en 852, 62 pixels op 874 en meer, en 62 pixels op 832 als slechtste geval) zijn de sporen 338 tot 400 pixels breed, en loopt in licht en donker op `/wedstrijden`, de homepage, `/podcasts` en `/bronnen` niets over.
  Alle andere vermeldingen van 56 rem in dit bestand, in de beslissingen over de kolommen, de balk en `/wedstrijden`, zijn nu 52 rem; de **Later:**-regels staan bij de drie beslissingen die de kolommen vastleggen.
- **Alternatieven:** 44 rem voor een gewone zijbalk en 52 rem voor een brede (benut elke indeling, maar twee grenzen om gelijk te houden).
  Een lagere grens met smallere kolommen van 18 tot 20 rem (knijpt tabellen en kaarten).
  Voor de brede zijbalk een hogere grens dan 52 rem (laat precies de telefoons in één kolom waarvoor het issue is, en de balk en de kolommen wisselen dan op twee plaatsen).
  Een grens op oriëntatie of hoogte (laat zoom en tekstvergroting op een liggend scherm twee kolommen houden, en breekt het herschikken).
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.
- **Later:** zie _De pagina heeft twee kolommen vanaf 52 rem breed én 32 rem hoog, anders één_ (19 november 2026): de grens is niet meer alleen een breedte, ook een liggende telefoon krijgt één kolom.
  Het getal staat in `page.css` twee keer, niet drie.
