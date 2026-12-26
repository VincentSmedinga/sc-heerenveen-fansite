# `DonutChart.WithTables` zet de ring naast de tabellen waar daar plaats voor is

- **Datum:** 1 december 2026
- **Besluit:** `DonutChart.WithTables` zet een donut en de `DataTable.Group` met zijn getallen naast elkaar, en onder elkaar waar dat niet past (#1814).
  - **Wanneer:** de ring en drie tabellen passen naast elkaar op de plek waar ze staan, wat de breedte van het scherm ook is.
    De tabellen vragen de breedte van drie rijen, met de lengte van een rij die de groep al kent (`rowLength`).
  - **De volgorde:** in de broncode staat eerst de ring en dan de tabellen.
  - **Gebruik:** alleen Uitslagen geteld op Resultaten.
    Op Cijfers en op de pagina van een club staat de ring boven de tabellen, zoals eerst.
- **Waarom:** in een brede kolom blijft naast de ring ruimte leeg, en met de tabellen ernaast is de kaart lager.
  De lengte van een rij verschilt per seizoen, dus de tabellen weten zelf wanneer ze passen.
- **Alternatieven:** een vaste breedte van de kaart als grens (houdt geen rekening met lange rijen, zoals bij alle seizoenen); de opmaak in de site (die staat in het designsysteem); de ring altijd boven de tabellen (de kaart blijft dan hoog).
- **Later:** zie _`DonutChart.WithTables` zet ook twee ringen naast hun tabel_ (1 december 2026): ook Doelpunten per kwartier op Doelpunten gebruikt haar.
  Wat hier over één ring en drie tabellen staat, blijft gelden.
- **Later:** zie _Uitslagen geteld is een balk en drie tabellen, zonder ring_ in `site/` (25 december 2026): Uitslagen geteld gebruikt `DonutChart.WithTables` niet meer.
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ (26 december 2026, #2617): `DonutChart` bestaat niet meer.
