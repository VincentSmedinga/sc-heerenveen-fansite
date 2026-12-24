# Een nieuw component voor de uitslagen van een speelronde

- **Datum:** 6 december 2026
- **Besluit:** `RoundResults` toont de wedstrijden van twee andere clubs, met `Card`, `Heading`, `List` en de dichte rijen (#786).
  Een schermlezer hoort per wedstrijd de thuisclub, de uitclub en de uitslag in woorden, zoals "Testdorp FC tegen Proef Boys, uitslag 3 tegen 1".
  De rij die je ziet, is voor een schermlezer verborgen.
- **Waarom:** `Match` heeft altijd sc Heerenveen aan één kant, en `OnThisDay` heeft het warme vlak, het jaar en de kleur van onze uitslag.
  "Tegen" tussen de doelpunten volgt hoe `Match` een uitslag laat voorlezen, en het woord "uitslag" volgt _De rij van de gespeelde score zegt "uitslag" alleen voor een schermlezer_.
- **Alternatieven:** `Match` uitbreiden met een wedstrijd zonder sc Heerenveen (een component met twee rollen); `OnThisDay` hergebruiken (verkeerd vlak en kleuren).
- **Later:** zie _De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen_ (23 december 2026, #2476): de rijen staan in de kleine tekst.
- **Later:** `OnThisDay` heeft sinds 23 december 2026 het zachte vlak, niet meer het warme (#2488).
