# `ShortMatch` toont de uitkomst met kleur en gewicht, zoals `Match`

- **Datum:** 31 oktober 2026
- **Besluit:** de uitslag in `ShortMatch` is groen bij winst, rood bij verlies en neutraal bij gelijkspel, voor sc Heerenveen, thuis en uit, zoals in `Match` (#510).
  - **De regel:** `Match` en `ShortMatch` gebruiken dezelfde hulpfunctie, `outcomeOf` in `components/outcome.ts`, en niet een kopie.
    De uitkomst volgt uit `goalsFor` en `goalsAgainst`.
  - **De opmaak:** dezelfde klassen (`hf-match-win`, `hf-match-loss`, `hf-match-draw`) en dezelfde tokens (`--hf-colour-outcome-win`, `-loss` en `-draw`).
    Er komt geen eigenschap en geen schakelaar: elke `ShortMatch` krijgt de kleur.
  - **Het gewicht** was al dat van `Match` (`--hf-figure-font-weight`), dus de CSS van de uitslag verandert niet.
    In geforceerde kleuren vervangt de browser de kleur en blijft het gewicht.
  - **Het contrast** haalt 4,5:1 op de vier vlakken van een kaart (wit, zacht, warm en sterk), in licht en donker: het laagste is 5,31:1 (winst en gelijkspel op het warme vlak in licht).
    Er is dus geen kleur aangepast.
    `pnpm test:stories` toetst het met axe op een story per vlak, in licht en donker.
  - **Een bekerwedstrijd na strafschoppen** staat in `ShortMatch` als gelijkspel, omdat het onderdeel de strafschoppen niet kent.
    Dat is een bekende beperking, geen onderdeel van dit besluit.
    **Later:** zie _Een wedstrijd die we op strafschoppen winnen, telt overal als winst_ (7 november 2026) in `site/`: `ShortMatch` krijgt de strafschoppen als eigenschappen, kleurt de uitslag naar de serie en laat een schermlezer "na strafschoppen 4 tegen 3" horen; de regel zelf toont alleen de stand na de verlenging.
    **Later:** 14 december 2026: de regel toont ook de stand van de serie (zie _`ShortMatch` toont na strafschoppen ook de stand van de serie_ in `designsysteem/`).
  - **`ShortStaff`** leent de opmaak maar heeft geen uitslag, dus hij blijft zoals hij was; een test laat dat zien.
- **Waarom:** in een lijst als de wedstrijden tegen één club, Uitersten of De nul gehouden ziet een supporter zo in één oogopslag wat we wonnen en verloren.
  De eerdere reden om het weg te laten (alle regels van De nul gehouden hebben dezelfde soort uitslag) gold niet voor de andere lijsten, en een regel die zo hoort te werken als `Match` hoort ook dezelfde kleur te hebben.
  Een gedeelde functie voorkomt dat de twee onderdelen op den duur een andere uitkomst kleuren.
  De kleur is een aanvulling op de cijfers en niet het enige teken: de tekst voor een schermlezer blijft "3 tegen 0".
- **Alternatieven:** een eigenschap om de kleur uit te zetten (niemand vroeg erom, en elke lijst zou een keuze moeten maken); de regel kopiëren naar `ShortMatch` (twee plaatsen die uit elkaar kunnen lopen); een eigen klasse per uitkomst in `short-match.css` (dezelfde kleuren op twee plaatsen).
- **Later:** zie _Een uitslag van één wedstrijd staat met de thuisclub eerst, ook in `ShortMatch`_ (2 november 2026): de kleur van de uitkomst blijft vanuit sc Heerenveen, maar de cijfers en de tekst voor een schermlezer staan nu in de volgorde van de wedstrijd, en niet meer "3 tegen 0" vanuit onze kant.
