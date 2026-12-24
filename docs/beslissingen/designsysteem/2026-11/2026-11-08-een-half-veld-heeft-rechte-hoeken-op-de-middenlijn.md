# Een half veld heeft rechte hoeken op de middenlijn

- **Datum:** 8 november 2026
- **Besluit:** de twee hoeken van een half veld van `MatchPitch` (#911) die op de middenlijn liggen, zijn recht.
  De twee hoeken aan het doel blijven afgerond, net als de vier hoeken van het hele veld.
  Rechtop zijn dat de hoeken boven bij sc Heerenveen en onder bij de tegenstander.
  Liggend zijn het de hoeken rechts bij sc Heerenveen en links bij de tegenstander.
- **Waarom:** het halve veld is een helft van het hele veld, en een middenlijn met afgeronde hoeken laat het veld eruitzien als een los vlak.
  De rechte rand laat zien dat de andere helft ontbreekt.
- **Eigen keuzes bij het bouwen:**
  - het halve veld van alleen de tegenstander stond liggend nergens in Storybook, dus daar komt het verhaal `HalfPitchOpponentLyingDown` voor.
- **Alternatieven:** alle vier de hoeken afgerond laten, zoals nu; alle vier de hoeken recht maken, ook die aan het doel.
