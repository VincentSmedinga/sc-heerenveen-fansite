# Een irrelevant verhaal gaat 14 dagen nadat de feed het noemde weg

- **Datum:** 23 december 2026
- **Besluit:** de eerste import van de dag verwijdert elk verhaal waarvan alle berichten `irrelevant` zijn en meer dan 14 dagen geleden voor het laatst in de feed stonden (#2429).
  Alleen hele verhalen gaan weg, en niets waar een redacteur aan zat of dat in een mail stond.
  Een bron verliest alleen iets als hij aanstaat, geen van zijn feeds nu faalt en elke feed in de laatste 14 dagen nog iets noemde.
  Een feed die niet verandert, stempelt zijn berichten niet opnieuw, en een bericht in twee feeds staat onder maar een ervan.
- **Waarom:** de tabel groeide met ongeveer 7.000 berichten per week, waarvan 96% irrelevant, en de queries van de koppen werden daar trager van.
  Een irrelevante versie van een relevant verhaal is nodig om de versies bij elkaar te houden.
  Wat de import verwijdert, komt niet terug, dus bij twijfel blijft een verhaal staan.
- **Alternatieven:** 30 of 60 dagen (een grotere tabel); niets verwijderen; losse irrelevante berichten verwijderen (dat breekt de versies van een verhaal).
