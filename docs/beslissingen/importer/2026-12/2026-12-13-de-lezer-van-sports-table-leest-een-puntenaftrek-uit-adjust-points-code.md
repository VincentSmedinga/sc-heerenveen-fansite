# De lezer van `Sports table` leest een puntenaftrek uit `adjust_points_<code>`

- **Datum:** 13 december 2026
- **Besluit:** de lezer van het sjabloon `Sports table` leest per club `adjust_points_<code>` (#2034).
  De punten zijn 3 × gewonnen + gelijk + die waarde, en `points_deducted` is de aftrek als positief getal.
  - `-18` en `−18` zijn 18 punten aftrek.
    `0` en een leeg veld zijn geen aftrek.
  - Een positieve waarde of iets anders dan een geheel getal is een fout met de naam van de club.
    De import van dat seizoen schrijft dan niets.
  - `checkStandings` verandert niet, want die rekent al met de aftrek.
- **Waarom:** op 13 december 2026 had Vitesse op acceptatie 24 punten in 2023/24.
  Het waren er 6, want de KNVB trok 18 punten af.
  De pagina heeft de aftrek in `|adjust_points_VIT=-18`, en de lezer sloeg die regel over.
  `checkStandings` merkte niets, omdat de punten en de aftrek uit dezelfde berekening kwamen.
  Van de pagina's met dit sjabloon (2013/14 en 2020/21 tot en met 2026/27) heeft alleen die van 2023/24 zo'n regel.
- **Nadeel:** krijgt een club er ooit punten bij, dan stopt de import van dat seizoen tot we daarover besluiten.
  Een `adjust_points` met een code die niet in `team_order` staat, leest de import niet.
- **Alternatieven:** een positieve waarde bij de punten tellen (`points_deducted` kan niet onder nul, dus dat vraagt een migratie, voor iets wat we niet hebben gezien).
  Een vaste correctie voor Vitesse 2023/24 in de code (elke nieuwe aftrek vraagt dan een codewijziging).
  Een onleesbare waarde als geen aftrek lezen (dat bewaart verkeerde punten zonder melding).
