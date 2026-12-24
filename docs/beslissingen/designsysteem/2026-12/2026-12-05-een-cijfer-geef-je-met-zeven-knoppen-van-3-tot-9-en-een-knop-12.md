# Een cijfer geef je met zeven knoppen van 3 tot 9 en een knop +½

- **Datum:** 5 december 2026
- **Besluit:** de `RatingScale` (#1956) heeft zeven keuzerondjes voor de hele cijfers 3 tot en met 9 en een selectievakje "+½", getekend als een pil met ronde einden.
  Het cijfer is het hele cijfer, plus een half punt als +½ aan staat, dus van 3 tot 9½.
  - Het halve punt is altijd het teken ½, nooit "1/2" of ",5".
    Het selectievakje heet "+½ voor `<naam>`", met " voor `<naam>`" verborgen, zodat de zichtbare tekst in de naam staat.
  - De indeling volgt de breedte van de kaart, met een containerquery in rem: één rij vanaf 24,25rem, twee rijen van vier vanaf 11,75rem, en rijen van twee daaronder.
    Elke knop is minstens `--hf-size-control` hoog en breed, en hoogstens 4rem breed.
  - In geforceerde kleuren krijgen een gekozen cijfer en +½ aan de vulling `Highlight` en de tekst `HighlightText`, naast de dikkere rand.
  - Het gekozen cijfer staat als getal rechts naast de naam, zoals "7", "7½" of "+½".
    Het staat buiten de legenda en heeft `aria-hidden`, want de knoppen zeggen het al.
  - Dat getal tekent CSS met `:has()` uit wat gekozen is, zonder JavaScript.
    Het issue vroeg het getal alleen met JavaScript; met CSS staat het er ook zonder, en blijft het onderdeel zonder clientcode.
  - `ratingGrades` is 3 tot en met 9.
- **Waarom:** een heel cijfer kost nog steeds één tik, de knoppen zijn op een telefoon het grootst (zo'n 60 pixels breed), scrollen kiest nooit per ongeluk een cijfer, en alles werkt zonder JavaScript.
  Cijfers onder de 3 en een 10 komen bijna niet voor.
  Een 10 vraagt een achtste knop en een regel dat 10 + ½ niet mag.
- **Alternatieven:**
  - elf knoppen van 4,5 tot 9,5;
  - een schuifbalk in halve punten of in tienden: die heeft JavaScript nodig voor "nog geen cijfer", verschuift makkelijk bij het scrollen, en tienden zijn op 320 pixels 5 pixels per stap;
  - het cijfer typen: traag op een telefoon, en het vraagt fouten voor "7,35" of "11";
  - dertien knoppen van 3 tot 9 met de halve ertussen: 32 pixels breed op 320;
  - hele cijfers met +¼, +½ en +¾: drie rijen knoppen per speler, en terug naar een heel cijfer vraagt zonder JavaScript een vierde knop;
  - het bereik 3 tot 10, of 1 tot 10 zoals eerst, plus +½: drie rijen op een telefoon;
  - het getal naast de naam met JavaScript, in een clientcomponent.
