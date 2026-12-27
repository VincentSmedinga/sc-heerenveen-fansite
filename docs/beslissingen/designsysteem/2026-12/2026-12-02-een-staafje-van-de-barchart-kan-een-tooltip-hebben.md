# Een staafje van de BarChart kan een tooltip hebben

- **Datum:** 2 december 2026
- **Besluit:** een staafje van de `BarChart` krijgt de optie `tooltip` (#1896).
  Heeft een staafje er een, dan krijgt de grafiek dezelfde aanwijzer als een `BarChart.Trend` met `labels`: een muis of pen toont de tooltip van het dichtstbijzijnde staafje, bovenop dat staafje, en een vinger met een tik.
  Een staafje van een paar heeft geen tooltip.
- **Waarom:** de kaart Herkomst door de jaren heeft een tooltip per seizoen, met het seizoen en het aandeel, en geen lijn.
  De aanwijzer van de lijn (`TrendPointer`) doet al wat nodig is, dus er komt geen nieuw onderdeel bij.
- **Alternatieven:** een `BarChart.Trend` over de staafjes alleen voor de tooltip (dan staat er een lijn die niets toevoegt); geen tooltip (de zin en de tabel geven de getallen al als tekst).
- **Later:** zie _Selecties zet Nederlandse en buitenlandse spelers niet tegenover elkaar_ in `redactie/`.
