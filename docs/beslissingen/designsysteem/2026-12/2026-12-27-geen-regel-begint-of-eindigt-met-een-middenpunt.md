# Geen regel begint of eindigt met een middenpunt

- **Datum:** 27 december 2026
- **Besluit:** op de openbare pagina's staat een middenpunt alleen tussen twee delen op dezelfde regel (#2754).
  - `Dot` is een gewone spatie, en de punt is de achtergrond van die spatie.
    Een browser laat een spatie aan het eind van een regel vallen, en dan verdwijnt de punt mee.
  - `DotLine` zet de delen van een regel achter elkaar, en houdt elk deel bij elkaar tot het niet op een regel past.
  - Een schermlezer hoort geen punt, en wat er nu tussen de delen klinkt, zoals een komma.
  - Niet veranderd: het beheer, wat alleen op papier staat, de afbeelding van een kaart, de keuzes in een `select` en de titel van het tabblad.
- **Waarom:** een punt zonder iets ernaast scheidt niets en leest slordig.
  CSS kan niet vragen of iets aan het begin of eind van een regel staat, maar een spatie valt daar al weg.
  Zo werkt het ook in gecentreerde en rechts uitgelijnde tekst, en zonder JavaScript.
- **Nadeel:** de punt is geen letter meer, dus wie de tekst kopieert krijgt een spatie.
- **Alternatieven:** alleen de regels van een wedstrijd aanpassen; de punt aan het eind van het deel ervoor houden (de regel tot nu toe); de punt met `overflow` buiten de regel laten vallen (werkt niet bij gecentreerde tekst); met een script meten.
