# Een seizoen zonder gegevens heeft geen kaart Onze plek per speelronde

- **Datum:** 9 november 2026
- **Besluit:** de kaart ontbreekt, en dus ook de link in "Op deze pagina:", als de uitslagen niet van alle clubs zijn, er geen stand is of er in de stand punten zijn afgetrokken.
  Er komt geen lege kaart en geen zin voor in de plaats.
  De regel is `placePerRoundOf` (undefined betekent geen kaart), met tests voor elk van de gevallen.
- **Waarom:** een kaart die niets toont, vraagt om uitleg die niet helpt.
  Een foute lijn is erger dan geen lijn: de uitslagen laten een aftrek van punten niet zien, dus de plek na elke ronde zou kloppen met niets.
  Wikipedia heeft voor sommige seizoenen alleen onze eigen wedstrijden.
- **Alternatieven:** een zin dat we de plek per ronde niet hebben; de lijn tonen en een aftrek vermelden.
