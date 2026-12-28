# De links naar een vorig en volgend seizoen zijn een eigen component

- **Datum:** 28 december 2026
- **Besluit:** `SeasonNeighbours` is een eigen component naast `MatchNeighbours`, met "Alle seizoenen" als derde link in het midden.
  `PlayerFiguresTable` toont de tabel zonder opstellingen met `lineUps={false}`, en laat de kaarten weg met `cards={false}`.
- **Waarom:** een wedstrijd en een seizoen delen alleen de vorm: een wedstrijd heeft een club, een stadion en een uitslag, een seizoen heeft een naam en hoe ver we kwamen.
  Zo verandert de pagina van een wedstrijd niet.
- **Alternatieven:** een algemene vorm van `MatchNeighbours` waar beide op bouwen; een aparte tabel voor seizoenen zonder opstellingen.
