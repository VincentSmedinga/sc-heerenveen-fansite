# De competitie heet naar de wedstrijden die we tellen

- **Datum:** 30 november 2026
- **Besluit:** telt een tekst de Eredivisie en de Eerste divisie samen, dan heet dat "de competitie" (#1762).
  Telt hij er maar één, dan noemt hij die.
  Er komt geen aparte keuze voor alleen de Eredivisie.
  `leagueWords` in `apps/site/src/competition.ts` kiest de naam uit de competities van de wedstrijden.
  Een kaart die alleen de Eredivisie telt, blijft "de Eredivisie" zeggen.
  De lijst Tegenstanders leest daarvoor de competities van alle gespeelde wedstrijden.
- **Waarom:** "de Eredivisie" klopt niet voor 38 van de 1.200 competitiewedstrijden.
  Zes keuzes passen niet naast elkaar op een telefoon, en de kaart Per competitie toont de Eredivisie al apart.
- **Alternatieven:** overal "de competitie", ook bij een seizoen met alleen de Eredivisie (minder precies); een keuze Eredivisie erbij en Alles weg (moeilijk te ontdekken); een keuze die je opzij schuift (keuzes uit beeld).
