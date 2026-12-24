# De keuze van competitie heeft vier waarden, en Alles telt elke wedstrijd

- **Datum:** 14 november 2026
- **Besluit:** Alles, Eredivisie, Beker en Europa (#1209).
  Alles telt elke gespeelde wedstrijd, ook Europa, de play-offs en de Eerste divisie.
  - **Het adres:** Alles heeft geen parameter; de andere zijn `?competitie=eredivisie`, `?competitie=beker` en `?competitie=europa`.
    Een andere waarde is "niet gevonden", ook de waarde van een ander aantal hoofdletters.
  - **Europa** telt elke Europese beker en de play-offs erom, dezelfde lijst als het filter Competitie in Zoeken (`competitionGroups`).
    De Johan Cruijff Schaal telt alleen bij Alles.
  - **Wat de schakelaar toont:** een waarde zonder gespeelde wedstrijd in het bereik van de pagina staat er niet in, en blijft er één waarde over, dan is er geen schakelaar (`optionsOf`).
    Een pagina die een waarde zonder wedstrijden in het adres heeft, houdt die waarde in de schakelaar, zodat de weg terug naar Alles er is.
    Een pagina van een seizoen telt met Alles als het seizoen geen wedstrijd van de gekozen competitie heeft (`choiceFor`).
  - **De Eerste divisie** speelden we in 1991/92 en 1992/93: de waarde Eredivisie telt dan de Eerste divisie en heet "Eerste divisie".
    Een pagina met wedstrijden van beide, zoals Tegenstanders, noemt de waarde "Competitie" (`leagueLabel`).
  - **De maat:** de schakelaar is nu de normale maat van 44 pixels in plaats van de kleine van 36, zodat elke waarde een doel van 44 pixels is.
    Op een telefoon van 390 pixels staan de vier waarden op één regel.
  - **Spelers per seizoen:** de kolom W bij de doelpuntenmakers rust op de cijfers van Wikipedia, die alleen de Eredivisie en de KNVB Beker kennen.
    Bij Europa is de kolom er niet.
  - **Eén component:** `CompetitionLinks` (de links) en `CompetitionSwitch` (de links voor de wedstrijden van een seizoen) dienen alle pagina's met de schakelaar: Cijfers, Spelers, Tegenstanders, de pagina van een club en de pagina van een speler.
- **Waarom:** de 107 Europese wedstrijden en de play-offs stonden in geen enkel cijfer.
  Een waarde die niets telt, is een doodlopende keuze.
- **Alternatieven:** de twee waarden van nu houden; de waarden Beker en Europa alleen bij een seizoen met zulke wedstrijden tonen, zonder de uitzondering voor een adres met een lege waarde.
- **Later:** vervangt de twee waarden in _Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom_ (6 november 2026) en _De kaart Per seizoen van een speler laat kiezen tussen alle wedstrijden en de Eredivisie_ (11 november 2026); `playedBesidesEredivisie` is `playerCompetitionOptions` geworden en `playerSeasonsOf(facts, 'Eredivisie')` neemt een lijst competities.
- **Later:** de keuze heeft sinds #1282 vijf waarden: Alles, Eredivisie, Play-offs, Beker en Europa, Europa telt de play-offs niet meer, en Beker telt ook de Johan Cruijff Schaal; zie _De play-offs voor Europees voetbal zijn een keuze van een eigen, tussen Eredivisie en Beker_.
