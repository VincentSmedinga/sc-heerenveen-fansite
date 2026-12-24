# Met grote tekst breken koppen, de balk Op deze pagina, lange woorden, korte regels en zoekvelden af

- **Datum:** 6 december 2026
- **Besluit:** de regel hierboven, voor wat #1792 en #1793 niet raakten (#1791).
  Een woord dat op de regel past, blijft heel, dus met gewone tekst verandert er niets.
  - **Koppen:** een woord in een kop dat langer is dan de regel, breekt af (`overflow-wrap: anywhere` op `h1` tot `h6`).
    Is het venster smaller dan 20em, dan met een koppelteken (`hyphens: auto`), en alleen in een woord van minstens 6 letters, met minstens 3 aan elke kant.
    Zo gaat een kort woord als "tegen" heel naar de volgende regel, en staat er nooit een losse letter van een woord op een regel.
    Bij gewone tekst is een venster van 320 pixels 20em, dus dit geldt alleen voor een telefoon met grotere tekst.
    Kent de browser de taal niet, dan breekt het woord zonder koppelteken.
    Een kop in een kaart met een knop voor een afbeelding blijft naast die knop.
    De pagina's `offline.html` en `storing.html` volgen dezelfde regel voor hun kop.
  - **Gewone tekst en lijsten:** een woord dat langer is dan zijn regel, breekt af (`overflow-wrap: break-word` op `body`).
    Dat laat de kleinste breedte van een vak met rust, dus een kolom van een tabel blijft zo breed als haar langste woord, en de tabel schuift.
  - **Balk Op deze pagina:** loopt de balk om (vanaf 20em of smaller), dan loopt een link die niet op een regel past over meer regels, eerst tussen de woorden.
    Hij blijft minstens 2,25 rem hoog.
    De rij die opzij schuift, houdt haar links op één regel.
  - **Korte regels:** de periode van `ShortLine` en `ShortStaff` is nooit breder dan de regel.
    Is ze breder, dan staat ze op een eigen regel en breekt ze af, eerst tussen de woorden.
  - **Zoeken:** `Field` en `FilterList` hebben één kolom die nooit breder is dan hun plek (`minmax(0, 1fr)`).
    Een tekstveld wordt dan smaller, en een label of hulptekst breekt af.
    Een naam in een `Chip` breekt af binnen de chip.
- **Waarom:** met de tekst van de browser op 200 procent waren op 320 pixels `/wedstrijden` en de pagina van een seizoen 143 pixels te breed door de link "Play-offs Conference League", de pagina van een club 120 door "Doelpuntenmakers tegen …", `/toegankelijkheid` 105 door zijn kop, de stadions van een club 105 door "10 aug 2019 t/m 2019/20", `/tegenstanders` 58, `/updates` 45, `/wedstrijden/rondom/alle` 33, `/wedstrijden/historie` 19, de zoekpagina tot 38 en de kop "Strafschoppenserie" 140.
  Na de wijziging maken deze onderdelen geen pagina breder, gemeten met de verzonnen gegevens van de toegankelijkheidscontrole, met alle uitklapvakken open.
  Chromium breekt "DOELPUNTENMAKERS" in hoofdletters met een koppelteken af als de pagina Nederlands is.
  Het zet ook een koppelteken in een woord aan het eind van een regel dat op de volgende regel had gepast, zoals "TE-GEN".
  Daarom staan koppeltekens alleen aan onder 20em.
  Daar nemen we het voor lief: met grote tekst op een telefoon kan een kop "TEST-DORP" tonen, ook als "TESTDORP" op de volgende regel had gepast.
  Met een grens van 10 letters brak "UITSLAGEN" (9 letters) in een kaart op de pagina van een club zonder koppelteken af, met de N alleen op een regel.
- **Alternatieven:** overal koppeltekens in koppen (dan verandert ook een kop met gewone tekst); koppeltekens alleen in woorden van 10 letters of meer (dan staat er een losse letter op een regel); nergens koppeltekens, alleen afbreken (een afgebroken woord zonder teken leest slechter); `overflow-wrap: anywhere` op `body` (dan breken ook woorden in een tabel die nu schuift); de links in de balk inkorten of verbergen op een telefoon (dan valt er iets weg); het tekstveld een vaste kleinere breedte geven (te smal met gewone tekst).
- **Later:** sinds 6 december 2026 staat de regel voor koppeltekens niet meer bij de koppen maar op `body`, voor alle tekst; zie _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960).
  Voor koppen verandert er niets.
- **Later:** sinds 8 december 2026 doet de balk van de subpagina's (`NavigationBar`, zoals de balk van Beheer) hetzelfde als de balk Op deze pagina (#2016).
  Daar maakte "Mijn account" met een voornaam erachter de pagina breder dan een telefoon met grote tekst.
