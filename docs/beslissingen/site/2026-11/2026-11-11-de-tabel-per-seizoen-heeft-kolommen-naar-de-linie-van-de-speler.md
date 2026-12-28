# De tabel Per seizoen heeft kolommen naar de linie van de speler

- **Datum:** 11 november 2026
- **Besluit:** een doelman heeft G gespeeld, N nul, T tegendoelpunten en Y geel; iedereen anders heeft G gespeeld, B basis, D doelpunten en A assists (#1082).
  Een kolom zonder één cijfer in welk seizoen dan ook valt weg.
  De rijen zijn de seizoenen, het nieuwste bovenaan, en onderaan staat Totaal.
  De eerste cel is het seizoen als link naar de pagina Spelers van dat seizoen, met het rugnummer erachter.
  Onder de tabel staan de letters met hun woorden en de zinnen over een streepje, de bron en het totaal.
  - **De nieuwe letters** komen in `tableColumns`: `N` voor nul (`cleanSheets`) en `T` voor tegendoelpunten (`conceded`).
    Ze waren vrij: `G`, `D`, `A`, `B`, `I`, `M`, `P`, `R`, `V`, `W` en `Y` zijn al vergeven.
  - **De kaart** is een gewone witte kaart met `DataTable`: de rijkop is de link, het rugnummer staat erachter op dezelfde regel (`aside`) en de rij Totaal is vet op de markeringskleur met een zwaardere lijn erboven (`total`).
    Beide zijn nieuw in `DataTable`; er is geen nieuw component.
- **Waarom:** een doelman wordt niet beoordeeld op doelpunten en assists, en een veldspeler niet op de nul.
  Zes kolommen op 320 pixels maken de tabel te breed, dus vier per linie.
- **Alternatieven:** één tabel met alle kolommen (te breed op een telefoon); de kolommen van de tabel Alle spelers (die hebben minuten, en die hebben we niet).
- **Later:** zie _Per seizoen toont de minuten van een speler, als elke wedstrijd een opstelling heeft_ (26 november 2026): er is een kolom met de minuten.
- **Later:** zie _De kaart Per seizoen toont ook de gele en rode kaarten_ (24 november 2026): zes kolommen per linie in plaats van vier, waarvan de laatste achter een knop op een telefoon.
- **Later:** zie _De minuten staan direct na gespeeld in elke tabel met cijfers van spelers_ (21 december 2026): bij een veldspeler staan de minuten direct na gespeeld, vóór de basis.
- **Later:** sinds 25 december 2026 staat de rij Totaal er alleen bij twee of meer seizoenen (#2608).
- **Later:** zie _Een cijfertabel met hoogstens vier cijferkolommen zet niets achter "Toon meer"_ (28 december 2026): bij hoogstens vier cijferkolommen staan ze op een telefoon allemaal in de tabel, ook de kaarten.
- **Later:** zie _Bij een speler die weg is, staat het oudste seizoen bovenaan_ (28 december 2026, #2831): bij een speler die weg is, staat het oudste seizoen bovenaan; Totaal blijft onderaan.
