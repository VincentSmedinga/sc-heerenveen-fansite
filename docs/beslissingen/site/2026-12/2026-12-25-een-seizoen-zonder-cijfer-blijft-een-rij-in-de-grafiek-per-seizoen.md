# Een seizoen zonder cijfer blijft een rij in de grafiek per seizoen

- **Datum:** 25 december 2026
- **Besluit:** de grafiek heeft een rij voor elk seizoen van de speler bij ons, het oudste bovenaan.
  Een seizoen waarvan we het cijfer niet hebben, toont het rustige streepje met "niet bekend" voor een schermlezer, en geen staaf (`missing` op een rij van `BarList`).
  Een seizoen waarin een doelman niet speelde, telt als bekend en toont 0, zonder gespeelde wedstrijden erachter.
  Hebben we maar een deel van de opstellingen en staat hij in geen daarvan, dan weten we niet of hij speelde: de grafiek van wedstrijden of de nul toont dan het streepje.
- **Waarom:** anders lijken seizoenen die ver uit elkaar liggen op buren.
- **Alternatieven:** zo'n seizoen weglaten; een gearceerde staaf, die een lengte suggereert.
