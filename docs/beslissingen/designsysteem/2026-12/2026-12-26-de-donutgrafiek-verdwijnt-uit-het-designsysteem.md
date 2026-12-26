# De donutgrafiek verdwijnt uit het designsysteem

- **Datum:** 26 december 2026
- **Besluit:** `DonutChart` is weg, met zijn stijlen, verhalen, tests en het token `--hf-colour-border-chart-slice` (#2617).
  Ook de eigenschap `marker` van een rij van `DataTable` is weg: alleen het blokje van de ring gebruikte haar.
  `marker` van een kolomgroep blijft.
- **Waarom:** na #2614 en #2616 tekent de site geen ring meer, en het forum gebruikt hem niet.
  Code die niemand gebruikt, moeten we wel onderhouden en toetsen.
  De regels van Gegevens tonen vragen niet om een ring.
- **Alternatieven:** bewaren voor later; uit de geschiedenis van git is hij altijd terug te halen.
