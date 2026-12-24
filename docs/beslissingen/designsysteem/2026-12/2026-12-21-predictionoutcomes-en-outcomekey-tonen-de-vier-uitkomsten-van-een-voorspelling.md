# `PredictionOutcomes` en `OutcomeKey` tonen de vier uitkomsten van een voorspelling, en het ScoreGrid heeft kleinere cijfers

- **Datum:** 21 december 2026
- **Besluit:** `PredictionOutcomes` (`Componenten/Weergave`) is de lijst van wat een fan voorspelde, met een blok per wedstrijd en Rust en Eind als twee regels erin (#2272).
  Elke regel zegt wat de fan voorspelde, wat er gespeeld is, en een van vier uitkomsten met een teken en een woord: Alles goed, Uitslag goed, Eén getal goed of Niets goed.
  `OutcomeKey` is de sleutel met de vier tekens en een korte uitleg, en `OutcomeMark` het teken.
  De punten staan in een `Tag` met de toon `highlight`.
- **Besluit:** de uitkomsten zijn niet alleen met kleur te onderscheiden: elk teken heeft een eigen vorm (een gevulde cirkel met een vinkje, een halve cirkel, een kwart cirkel en een lege cirkel met een streepje) en het woord staat er altijd bij.
  Alleen "Niets goed" heeft de rustige kleur van de tekst, de rest de kleur van een link.
  Bij weinig ruimte, onder 22rem eigen breedte, staat de uitkomst onder de scores.
- **Besluit:** de velden en de getoonde cijfers van `ScoreGrid` zijn kleiner en lichter: de kleine cijfermaat (`--hf-figure-font-size`) in het gewicht van de tekst, in plaats van de grote cijfermaat in het gewicht van een cijfer.
  `ScoreGrid` krijgt `hideLegend`, voor een raster in een kaart waarvan de kop al zegt waarvoor het is: de legenda blijft er voor een schermlezer.
- **Waarom:** het vinkje en het kruisje van `PredictionList` zeiden alleen goed of fout, en dat is dubbelzinnig bij een voorspelling die punten gaf zonder precies te kloppen.
  Een rustige kaart heeft kleine, lichte cijfers in de velden: de velden zijn om te tikken en niet om te lezen.
- **Alternatieven:** `PredictionList` uitbreiden met de vier uitkomsten (die lijst heeft één regel per wedstrijd, en hier zijn het er twee); kleur alleen (niet te onderscheiden zonder kleur); de legenda van het raster weglaten (een groep zonder naam voor een schermlezer).
