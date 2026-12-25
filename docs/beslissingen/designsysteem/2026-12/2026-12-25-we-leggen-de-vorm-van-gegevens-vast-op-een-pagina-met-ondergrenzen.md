# We leggen de vorm van gegevens vast op één pagina, met ondergrenzen

- **Datum:** 25 december 2026
- **Besluit:** de regels voor hoe een kaart gegevens laat zien staan op de pagina _Gegevens tonen_ in Storybook (#2587).
  Ze gelden voor nieuwe kaarten en voor kaarten die we wijzigen.
  - Een staafgrafiek vraagt 4 waarden.
  - Een ring, een verdeling of een lopend gemiddelde vraagt er 8.
  - Een gemiddelde, percentage of verdeelde balk vraagt 4 gebeurtenissen.
  - Een cijfer dat we maar voor een deel kennen, zetten we pas vanaf 70 procent in een ranglijst.
  - De reviewer legt een nieuwe of gewijzigde kaart naast de pagina, via de checklist voor code en beveiliging.
- **Waarom:** de vorm is nu vaak gekozen voor het volste geval.
  76 van de 112 clubs speelden maar een of twee wedstrijden tegen ons, en 172 van de 481 spelers hebben één seizoen.
- **Gevolg:** bestaande kaarten volgen de regels nog niet allemaal.
  Een beslissing over één kaart blijft gelden tot die kaart verandert; de pull request die haar verandert, zet de regel **Later:**.
- **Alternatieven:** per kaart blijven beslissen.
  Alleen de losse fouten herstellen.
