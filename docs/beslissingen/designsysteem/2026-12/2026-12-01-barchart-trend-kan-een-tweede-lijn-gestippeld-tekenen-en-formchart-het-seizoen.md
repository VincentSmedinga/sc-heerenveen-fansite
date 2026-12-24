# `BarChart.Trend` kan een tweede lijn gestippeld tekenen, en `FormChart` het seizoen ervoor

- **Datum:** 1 december 2026
- **Besluit:** `BarChart.Trend` heeft de optie `compare`: een tweede reeks op dezelfde plekken en dezelfde schaal, gestippeld in zand zoals `apart`, onder de lijn en zonder aan `values` te sluiten (#1826).
  De tooltip wijst ook de plekken aan waar alleen deze reeks een waarde heeft, en `labels` geeft de tekst van beide.
  - **`FormChart`** krijgt `previous` (de naam, de uitslagen en de competitie als die anders is) en `season`.
    De stippellijn is hetzelfde gemiddelde, geteld met `pointsPerWin`, de grafiek heeft plekken voor het langste van de twee seizoenen, en de sleutel zegt "Stippellijn 2025/26." of "Stippellijn 1992/93 (Eerste divisie).".
    De tooltip geeft beide gemiddelden met hun seizoen: "2026/27: **1,8**, 2025/26: 1,4".
- **Waarom:** `apart` is een stuk van dezelfde lijn dat aansluit op de plekken ervoor en erna, en dat past niet bij een seizoen dat verder doorloopt of eerder stopt.
  Eén `Trend` houdt één tooltip en één schaal.
  De streepjes verschillen in vorm van de lijn, dus kleur is niet het enige teken (1.4.1), en de zand-kleur is dezelfde die op Historie al staat.
- **Alternatieven:** `apart` voor het hele seizoen ervoor (het sluit aan op de lijn en trekt stukken mee als het seizoen ervoor langer of korter is); een tweede `BarChart.Trend` (twee tooltips die elk één lijn kennen, en de eerdere afwijzing "dubbele schaal en dubbel werk" blijft staan).
