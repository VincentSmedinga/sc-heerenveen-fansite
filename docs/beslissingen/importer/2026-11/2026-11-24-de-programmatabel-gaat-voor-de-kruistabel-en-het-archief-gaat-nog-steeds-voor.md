# De programmatabel gaat vóór de kruistabel, en het archief gaat nog steeds voor

- **Datum:** 24 november 2026
- **Besluit:** voor 2006/07 vult de import van een seizoen (`import:season`) eerst het programma van de seizoenspagina (`fillFromSeasonProgramme`, #1623) en daarna de kruistabel (`fillResultsFromCrossTables`, #1621) (#1637).
  Een wedstrijd die het programma kent, is dan al gevuld en blijft voor de kruistabel buiten beeld.
  Een uitslag die het archief van de Fansite heeft, gaat nog steeds voor, en een verschil met Wikipedia wordt nooit stil opgelost: het blijft een regel in het logboek en een melding in het controleverslag.
- **Waarom:** de kruistabel van `Eredivisie 2006/07` heeft voor de twee wedstrijden tegen Ajax de uitslagen van de play-offs in plaats van die van de competitie.
  Wikipedia kan dus ook ongelijk hebben, en een tweede bron vangt dat op.
- **Alternatieven:** Wikipedia laten winnen bij een verschil (riskant om dezelfde reden); een veld dat bijhoudt waar een uitslag vandaan komt (meer dan twee wedstrijden rechtvaardigen dat niet); een vlag in het beheer.
