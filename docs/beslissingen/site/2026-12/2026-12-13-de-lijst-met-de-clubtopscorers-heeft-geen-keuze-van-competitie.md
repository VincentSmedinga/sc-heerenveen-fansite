# De lijst met de clubtopscorers heeft geen keuze van competitie

- **Datum:** 13 december 2026
- **Besluit:** de pagina `/spelers/historie/clubtopscorers` (#2061) telt alle competities en heeft geen keuze, en leest dus geen `?competitie=`.
  - De link terug en de link op de kaart nemen niets mee.
  - `ListPage` krijgt daarom een lijst zonder `competition` en zonder `matches`: dan is er geen schakelaar.
  - De kaart en de pagina delen de tabel (`ClubTopScorersTable`); alleen de pagina sorteert.
  - Een regel met meer spelers sorteert op de achternaam van de eerste speler.
  - De namen in een gedeelde regel staan zoals in de kaart, met een komma ertussen.
- **Waarom:** de kaart staat op Historie van de spelers, dat ook geen keuze heeft, en de pagina telt wat de kaart telt.
  Eén tabel voor de kaart en de pagina houdt de twee gelijk.
- **Alternatieven:** de keuze van competitie ook op deze pagina; een eigen opbouw naast `ListPage`; "en" tussen twee namen, alleen op deze pagina.
- **Later:** zie _Historie onder Spelers heet Selecties_ (26 december 2026): de pagina staat op `/spelers/selecties/clubtopscorers`.
