# `DonutChart.WithTables` zet ook twee ringen naast hun tabel

- **Datum:** 1 december 2026
- **Besluit:** `DonutChart.WithTables` zet een `DonutChart.Group` met twee ringen naast één tabel, en onder elkaar waar dat niet past (#1815).
  - **De tabel** staat met haar legenda in een `DonutChart.Table`.
  - **Wanneer:** de plek is zo breed als twee kolommen van de groep, de tabel van minstens 10rem en de ruimte ertussen.
    De groep krijgt van wat overblijft twee keer zoveel als de tabel.
  - **De volgorde:** in de broncode staan eerst de ringen en dan de tabel.
  - **Gebruik:** Doelpunten per kwartier op de themapagina Doelpunten.
    Op Cijfers staan de ringen boven de tabel, zoals eerst.
- **Waarom:** naast elkaar is de kaart ongeveer een derde lager: 586 in plaats van 861 pixels op een scherm van 1280 breed, met verzonnen gegevens.
  De tabel is nu het hoogste deel, dus half zo hoog vraagt een kleinere tabel of een andere leesvolgorde.
  Zonder blok eromheen komt de legenda als eigen kolom naast de tabel te staan, en de site heeft geen HTML van zichzelf.
- **Alternatieven:** een eigenschap van `DataTable` die tabel en legenda samenhoudt (verandert elke tabel); de legenda weglaten (dan zegt niets wat de iconen betekenen); de ringen altijd boven de tabel.
- **Later:** (24 december 2026, #2546) op Doelpunten per kwartier staan de twee ringen naast elkaar en de tabellen er altijd onder (`sideBySide` op `DonutChart.Group`).
- **Later:** zie _Doelpunten per kwartier toont voor en tegen als staven naast elkaar_ (25 december 2026).
  Die kaart heeft geen ringen meer.
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ (26 december 2026, #2617): `DonutChart` bestaat niet meer.
