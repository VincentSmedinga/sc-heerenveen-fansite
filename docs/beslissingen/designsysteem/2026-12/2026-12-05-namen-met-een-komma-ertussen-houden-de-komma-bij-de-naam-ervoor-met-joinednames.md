# Namen met een komma ertussen houden de komma bij de naam ervoor, met `JoinedNames`

- **Datum:** 5 december 2026
- **Besluit:** spelers die een plek delen, staan in één regel met een komma tussen de namen, en die komma blijft bij de naam ervoor (#1861).
  `JoinedNames` zet elke naam behalve de laatste met zijn komma in een `span` met `white-space: nowrap`, en de spatie erna buiten die `span`.
  De naam zelf krijgt `white-space: normal` terug, dus een lange naam breekt nog op een spatie.
  `TopScorersTable` en de drie plekken in de site die namen zo aan elkaar zetten, gebruiken het.
- **Waarom:** een naam met een link is een blok in de regel (`inline-block` in `player-name.css`), en de regel kon breken vóór de komma die erop volgde.
  Een regel begon dan met een komma.
- **Alternatieven:** een woordverbinder (U+2060) voor de komma, waarvan niet zeker is dat elke browser hem naast een blok in de regel volgt; de komma in de link zetten, waardoor hij onderstreept wordt en in de naam van de link komt.
