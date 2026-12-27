# De pagina Spelers toont de top van het seizoen in vier kleine kaarten

- **Datum:** 16 november 2026
- **Besluit:** de zijkolom van `/spelers` heeft in plaats van de sterke kaart "Cijfers van dit seizoen" vier zachte kaarten onder "De selectie in het kort": Topscorers, Assists, De nul gehouden en Minuten, in die volgorde (#1286).
  - **De ranglijsten:** Topscorers, Assists en Minuten tonen de eerste drie plaatsen, een regel per plaats, met de naam of namen, het getal en een balk (`BarList`).
    Delen één of twee spelers een plaats, dan staan hun namen op die regel, elk als link waar de speler een pagina heeft.
    Delen drie of meer spelers een plaats, dan staat er "4 spelers" zonder namen.
    Zo is elke kaart hoogstens drie regels hoog.
  - **Dezelfde getallen als de grote kaarten:** de kaarten gebruiken `topScorersOf`, `rankedPlaces` en `cleanSheetsOf`, en tellen alle competities van het gekozen seizoen.
  - **De nul gehouden:** één zin, zonder lijst en zonder groot getal: "**3 keer** de nul gehouden in 7 wedstrijden", met het aantal keren dikgedrukt (`Strong`).
    Daarna volgt de laatste keer met score, thuis of uit, tegenstander en dag.
    Een groot getal was te groot voor een kleine kaart naast drie kaarten met regels; de ontwerper vroeg om een zin.
    Bij nul keer staat er "Nog niet de nul gehouden dit seizoen." en geen regel over de laatste keer.
  - **Links:** elke kaart eindigt met een link naar haar grote kaart voor hetzelfde seizoen, met een eigen tekst: "Alle doelpuntenmakers", "Alle assists", "Alle wedstrijden waarin we de nul hielden" en "Alle minuten".
  - **Zonder gegevens:** een kaart zonder gegevens staat er niet.
    Assists en Minuten alleen bij een verslag dat klaar is, en een verslag dat niet te lezen is laat alleen die twee kaarten weg.
  - **Minuten:** onder de lijst staat "Van het maximum van 1170 minuten in 13 wedstrijden.": het hoogste aantal minuten dat een speler kan hebben, 90 voor elke wedstrijd met een verslag dat klaar is en 120 voor een wedstrijd met verlenging.
  - **Dikgedrukt getal in een zin:** past dit patroon ook elders, dan krijgt het een eigen plek in het designsysteem; nu is het alleen `Strong` in een `Text`.
  - **De kolom met het getal van `BarList`** is zo breed als het langste getal, met ruimte voor twee cijfers, zodat minuten met vier cijfers niet over de balk lopen.
- **Waarom:** een kaart met alleen een link nodigt niet uit, en de eerste drie namen van een lijst wel.
  Drie regels per kaart houden de zijkolom kort, ook als veel spelers evenveel hebben.
- **Alternatieven:** de kaart houden en er cijfers in zetten (vier onderwerpen worden één lange kaart); een lijst van wedstrijden bij De nul gehouden (die staat op de pagina Cijfers van de wedstrijden, waar de link heen gaat).
- **Later:** sinds 25 november 2026 staat de kaart Uitblinker bovenaan de zijkolom, is "De selectie in het kort" naar de brede kolom verhuisd en komt De nul gehouden na Minuten (zie _Spelers toont de Uitblinker van het seizoen bovenaan de zijkolom, en "In het kort" boven de selectie_, #1647).
- **Later:** zie _Elk aantal vanaf 1.000 krijgt een punt_ (30 november 2026) in `redactie/`: de zin schrijft nu "1.170".
- **Later:** sinds 1 december 2026 geldt de zin met "Nog niet" alleen voor het lopende seizoen (#1821); zie _Een afgelopen seizoen zegt niet "nog"_.
- **Later:** sinds 2 december 2026 staat naast de vier kaarten de kaart "Meer van 2026/27", met één feit en één link per thema (zie _De korte kaarten op Spelers blijven naast Meer van 2026/27_, #1891).
- **Later:** zie _De nul gehouden toont bij een seizoen twee lijsten, Thuis en Uit_ (7 december 2026, #2002): de kleine kaart De nul gehouden noemt de laatste keer niet meer en heeft geen link, maar toont alle wedstrijden van het seizoen in twee lijsten.
  De andere drie kaarten blijven zoals hier.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
- **Later:** zie _Een ranglijst van assists komt pas vanaf 70%_ (25 december 2026): onder de grens heeft de kaart Assists een zin in plaats van de eerste drie plaatsen.
- **Later:** zie _Een link naar een kaart komt op die kaart uit en zegt wat je daar vindt_ (25 december 2026, #2588): Assists en Minuten gaan naar de tabel met alle spelers en heten "Alle spelers op assists" en "Alle spelers op minuten".
- **Later:** sinds 25 december 2026 heet de kleine kaart "Topscorers" "Doelpuntenmakers" (#2590).
- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ (26 december 2026, #2650) in `designsysteem/`: een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
- **Later:** zie _Spelers en de pagina van een seizoen hebben geen kaart Meer van meer_.
- **Later:** zie _Een ranglijst met een vast geheel heeft altijd staven_ in `designsysteem/` (27 december 2026, #2787): de kaart Minuten heeft altijd staven.
