# Een spoor achter een balk is een tint die 1,3:1 haalt, geen 3:1

- **Datum:** 27 december 2026
- **Besluit:** elk spoor achter een balk in een lijst haalt 1,3:1 tot 1,4:1 tegen de kaart, in licht en donker (#2787).
  - Eén token, `--hf-colour-background-bar-track`: in licht 13% zwart en in donker 11% wit, doorzichtig, zodat hij de kleur van de kaart overneemt.
  - Geen kaart zet een eigen kleur meer; `--hf-card-track` is weg.
  - Een browser zonder `light-dark()` of `color-mix()` krijgt grijs-200.
  - De schakelaar met keuzes houdt zijn eigen token, `--hf-colour-background-track`.
- **Waarom:** in licht was het spoor met 1,14:1 heel flets, en sinds #2784 zegt zijn lengte iets.
  3:1 vraagt WCAG 1.4.11 hier niet: het aantal en het totaal staan als tekst achter de balk.
  Een grijs van 3:1 zou in licht even licht zijn als het groen, zodat het gespeelde deel wegvalt.
- **Alternatieven:** 1,6:1, waarbij het groen tegen het spoor op 2,0:1 komt en de lijn van "geen opstelling" minder opvalt; de kleur niet veranderen; een vaste grijstint per soort kaart.
