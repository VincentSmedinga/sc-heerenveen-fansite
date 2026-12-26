# `TopScorersTable` heeft de kolom Jaren en de balkschaal `scaleTo`, en `tableColumns` heeft H en S

- **Datum:** 14 november 2026
- **Besluit:** `TopScorersTable` krijgt de optie `showYears` met een tekst `years` bij elke speler, de optie `scaleTo`, en `tableColumns` krijgt `hattricks` (H) en `penalties` (S) (#1219).
  - **De kolom Jaren:** tussen de speler en de doelpunten, met het woord "Jaren" als kop en de jaren bij de club als tekst in de cel, zoals `2012–2014`.
    Het component rekent de jaren niet uit: de pagina schrijft ze.
    Zoals bij `showGoalsPerMatch` krijgt elke speler dan een eigen rij, en de spelers houden hun plaats en hun doelpunten.
    De regel onder de tabel blijft die van de doelpunten.
  - **`scaleTo`:** de doelpunten die een hele balk vullen.
    Zonder `scaleTo` vult de topscorer van de rijen de balk, zoals altijd.
    Een tabel met alleen een later deel van een lijst, zoals de plaatsen 11 tot en met 25 onder de eerste tien, geeft de doelpunten van de topscorer van de hele lijst, zodat de balken even lang zijn als boven.
  - **H en S:** de lijsten van alle seizoenen met de hattricks en de strafschoppen gebruiken `figure`, zoals Assists en Minuten.
    De `P` was al punten, dus de strafschoppen hebben de `S`.
- **Waarom:** de topscorers aller tijden willen de jaren bij de club zien, en een tweede tabel onder een `Disclosure` met balken die naar zijn eigen top schalen zou de elfde plek net zo lang maken als de eerste.
- **Alternatieven:** de jaren achter de naam in dezelfde cel (breekt af op een telefoon, en een schermlezer leest ze dan als deel van de naam); één tabel van 25 rijen in de `Disclosure`, met de eerste tien dubbel.
- **Later:** zie _De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij_ in `site/` (26 november 2026): de site gebruikt `scaleTo` niet meer, want de 25 plaatsen staan in één tabel; de optie blijft bestaan.
- **Later:** sinds 1 december 2026 staan de jaren op een smalle kaart onder de naam, in de rijkop (#1850); zie _Op een smalle kaart staan de jaren van een topscorer onder de naam_.
- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ (26 december 2026, #2650): een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
