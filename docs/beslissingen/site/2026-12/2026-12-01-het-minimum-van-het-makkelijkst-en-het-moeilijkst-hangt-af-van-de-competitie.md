# Het minimum van Het makkelijkst en Het moeilijkst hangt af van de competitie

- **Datum:** 1 december 2026
- **Besluit:** op beide kaarten telt een club mee vanaf een aantal gespeelde wedstrijden dat bij de keuze van de schakelaar hoort (#1841).
  Alles en de competitie vragen er 5, Beker 3, en Play-offs en Europa 2.
  - **Eén plek:** het aantal per keuze staat in `topPointsMinimum` in `apps/site/src/opponents.ts`.
    De berekening van beide kaarten, de regel onder de tabel en de zin zonder tabel gebruiken het.
- **Waarom:** met 5 telt in Europa geen enkele club mee, en in de play-offs twee van de acht.
  Tegen elk van die acht speelden we minstens twee keer, dus met 2 tellen ze allemaal mee.
- **Alternatieven:** overal 5 (de kaarten blijven bij Europa leeg); overal een lager minimum (in de competitie en bij alle wedstrijden is 5 goed te halen); een aantal per Europees toernooi (de schakelaar kent die keuze niet); 3 bij Play-offs (dan tellen vier clubs mee, en staan op beide kaarten dezelfde vier).
