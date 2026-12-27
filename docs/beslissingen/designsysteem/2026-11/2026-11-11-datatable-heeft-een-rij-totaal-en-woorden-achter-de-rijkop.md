# `DataTable` heeft een rij Totaal en woorden achter de rijkop

- **Datum:** 11 november 2026
- **Besluit:** een rij van `DataTable` kan `total: true` hebben, en dan is ze vet op de markeringskleur met een zwaardere lijn erboven, en `aside` zet woorden in secundaire tekst achter de rijkop op dezelfde regel, zoals het rugnummer achter een seizoen (#1082).
  `secondary` blijft de regel onder de rijkop.
- **Waarom:** de tabel Per seizoen moet de som zichtbaar scheiden van de seizoenen die ze optelt, en het rugnummer hoort bij het seizoen zonder de rij hoger te maken.
- **Alternatieven:** het totaal als aparte tabel of als gewone rij (niet te onderscheiden); het rugnummer als tweede regel met `secondary` (elke rij wordt twee regels hoog).
- **Later:** zie _De rij Totaal is een zachte vulling in de tint van de rijlijnen_ (27 december 2026): de rij Totaal heeft niet meer de markeringskleur en de zwaardere lijn.
