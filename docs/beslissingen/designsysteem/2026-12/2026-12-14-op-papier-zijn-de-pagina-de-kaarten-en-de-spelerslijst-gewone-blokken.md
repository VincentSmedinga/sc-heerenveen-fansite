# Op papier zijn de pagina, de kaarten en de spelerslijst gewone blokken

- **Datum:** 14 december 2026
- **Besluit:** op papier staan de pagina, de kolommen met kaarten, de groep kaarten en de donut met zijn tabellen als blokken onder elkaar, met een marge in plaats van een `gap` (#2109).
  - De spelerslijst is op papier geen container en heeft twee kolommen.
  - Onder de pagina staat op papier de ruimte van één cel, niet van twee.
  - De ring met de minuten op het veld heeft op papier geen masker: een schijf in de kleur van het vel dekt het midden af.
  - Op een veld met twee teams staat op papier de tegenstander boven en sc Heerenveen onder, ook zonder containerquery.
    Zonder die regel stonden in Firefox de teams omgekeerd, met beide keepers bij de middenlijn.
- **Waarom:** dit volgt uit proeven met Firefox.
  Een grid of flexvak dat niet op de rest van een vel past, schuift in zijn geheel door of loopt over de volgende kaart.
  Een container breekt niet over twee vellen: de spelersoverzichten hadden daardoor tientallen lege vellen.
  Een verloop met een masker tekent Firefox niet.
- **Nadeel:** Firefox past op papier geen containerquery toe.
  Een component toont daar zijn smalste vorm, en een staafdiagram mist zijn getallen en namen.
- **Alternatieven:** alleen de kleuren regelen (in Firefox begint de inhoud dan niet op het eerste vel); `overflow: visible` op alles (Firefox verkleint dan de hele pagina).
- **Later:** sinds 14 december 2026 heeft de spelerslijst op papier geen kolommen meer, maar drie spelers naast elkaar (#2128); zie _Op papier staan spelers met drie naast elkaar_.
- **Later:** zie _Op papier is de ring met de minuten een tekening in SVG_ (14 december 2026, #2127).
  De schijf die het midden afdekt, blijft.
- **Later:** Firefox past een containerquery op papier wel toe, maar deelt de pagina daarna niet opnieuw in (14 december 2026, #2121).
  De grafieken hebben er nu hun getallen en namen; zie _In Firefox hebben grafieken op papier dezelfde getallen en namen als in Chrome_.
- **Later:** op papier van 40 rem of breder ligt in Firefox het veld van een wedstrijd, met de teams naast elkaar, net als in Chrome (14 december 2026, #2138).
  De tegenstander boven en sc Heerenveen onder geldt daar nog op smaller papier.
  Zie _Op papier krijgt Firefox de brede vorm van een wedstrijd vanaf het begin_.
- **Later:** op papier is ook de plek van een tabel met balken een blok, met een marge (14 december 2026, #2113).
  Zie _Op papier zijn lijsten en tabellen met balken geen grid_.
- **Later:** een lange lijst in een container brak in Firefox 162 wel tussen twee rijen (16 december 2026, #2167).
  Dat is gemeten bij #2113, op een proefpagina met 120 rijen (pull request #2140).
  "Een container breekt niet over twee vellen" hierboven geldt dus niet voor elke container.
