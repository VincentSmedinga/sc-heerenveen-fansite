# Een wedstrijd met een verslag heeft zijn gemiste strafschoppen in het verslag en niet in `match_penalty_misses`

- **Datum:** 17 december 2026
- **Besluit:** een wedstrijd met een rij in `match_appearances` krijgt geen rij in `match_penalty_misses`, en een rij die hij al had verdwijnt bij de volgende import (#408).
- **Waarom:** zo telt de kaart Strafschoppen een strafschop niet twee keer.
- **Alternatieven:** beide bewaren en bij het tellen ontdubbelen.
- **Later:** zie _Een verslag zonder spelers van de tegenstander houdt diens gemiste strafschoppen in `match_penalty_misses`_ (19 december 2026).
