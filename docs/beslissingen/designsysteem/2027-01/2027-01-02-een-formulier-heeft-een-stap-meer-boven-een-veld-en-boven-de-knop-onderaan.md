# Een formulier heeft een stap meer boven een veld en boven de knop onderaan

- **Datum:** 2 januari 2027
- **Besluit:** tussen de tekst van een veld en het veld komt de kleine stap (`--hf-space-s`).
  Boven de knop of de rij knoppen onder aan een formulier komt de grote stap (`--hf-space-l`) (#3086).
  - Het veld, een groep keuzerondjes of vakjes en de onderdelen daarvan regelen hun eigen kleine stap.
    Label, uitleg en fout blijven even dicht op elkaar.
  - De regel voor de knop staat in `utilities/flow.css`.
    Onderaan betekent: na de knop komen alleen knoppen, tekst, meldingen en wat niets toont.
    Een knop met een veld erna verandert niet.
  - Een formulier op één regel en een formulier van kaarten veranderen niet.
  - Een `CheckboxGroup` houdt de gemiddelde stap onder haar legenda, die eruitziet als een kop.
    In een formulier met een knop krijgt ze geen `hf-space-end-s` meer.
- **Waarom:** de uitleg plakt aan het veld, en de knop leest als nog een veld.
  Een regel in het designsysteem houdt alle formulieren gelijk.
- **Alternatieven:** alleen de pagina van de testomgeving aanpassen (dan wijkt één formulier af).
  Ook de ruimte tussen velden vergroten (lange formulieren in Beheer worden nog langer).
  Een hulpklasse op elke knop (een Builder vergeet ze).
