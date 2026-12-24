# `BarChart.Trend` kan een stuk van de lijn gestippeld en in zand tekenen

- **Datum:** 19 november 2026
- **Besluit:** `BarChart.Trend` heeft een optie `apart`: een waarde per plek op dezelfde schaal, waarvan het stuk lijn gestippeld en in zand wordt getekend (`--hf-colour-chart-line-apart`, zand-500 in licht en zand-300 in donker, en `GrayText` in geforceerde kleuren).
  Dat stuk sluit aan op de plekken ervoor en erna, dus de lijn breekt niet.
  Een enkele waarde tussen twee gaten, die geen lijn heeft, krijgt een eigen stip, zodat hij niet verdwijnt.
  De hoogte van de grafiek volgt `--hf-bar-chart-height`, die de pagina op de grafiek kan zetten.
- **Waarom:** een stuk dat van een andere soort is dan de rest, zoals de seizoenen in een andere competitie, moet te zien zijn zonder dat de lijn breekt.
  De streepjes verschillen in vorm van de gewone lijn, dus kleur is niet het enige teken (1.4.1).
- **Alternatieven:** een holle stip per plek (te nadrukkelijk, en de lijn breekt); een tweede `Trend` over dezelfde grafiek (dubbele schaal en dubbel werk).
- **Later:** zie _Het gestippelde stuk van een lijn mag onder de grond_ (30 november 2026): een waarde van `apart` onder 0 komt onder de grond.
- **Later:** sinds 1 december 2026 kan een `Trend` ook een hele tweede lijn gestippeld tekenen, met de optie `compare`, zonder tweede `Trend` (zie _`BarChart.Trend` kan een tweede lijn gestippeld tekenen, en `FormChart` het seizoen ervoor_, #1826).
