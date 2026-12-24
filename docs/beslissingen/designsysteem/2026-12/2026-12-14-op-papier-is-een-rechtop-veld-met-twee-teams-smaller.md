# Op papier is een rechtop veld met twee teams smaller

- **Datum:** 14 december 2026
- **Besluit:** ligt het veld van een wedstrijd op papier rechtop, met twee teams, dan is het hoogstens 20 rem breed (#2113).
  Op gewoon A4 ligt het veld, en verandert er niets.
- **Waarom:** het rechtop veld is meer dan twee keer zo hoog als breed.
  Over de volle breedte past het niet op een vel, en dan brak het midden in een helft.
  Op 20 rem is het ongeveer 17 cm hoog, en dat past ook op A5.
- **Nadeel:** Firefox rekent op smal papier, zoals A5, de rijen van het veld nog met de breedte van het scherm.
  Daar blijft het veld hoger dan een vel en breekt het in een helft, zoals voor #2113.
- **Alternatieven:** het veld alleen op de middenlijn laten breken (elke helft moet dan een eigen blok zijn, in een andere volgorde dan in de code; dat lukte niet in Safari en Chrome zonder de opbouw te veranderen); de rijen in Firefox op papier een vaste maat in rem geven.
