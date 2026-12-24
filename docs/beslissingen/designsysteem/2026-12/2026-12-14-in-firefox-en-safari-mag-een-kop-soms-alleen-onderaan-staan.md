# In Firefox en Safari mag een kop soms alleen onderaan staan

- **Datum:** 14 december 2026
- **Besluit:** we accepteren dat in Firefox en Safari een kop soms als laatste op een vel staat (#2113).
- **Waarom:** die browsers kennen `break-after` niet, en kunnen een kop niet met CSS bij het volgende blok houden.
- **Alternatieven:** elke kop met zijn eerste blok in een extra element zetten (een wijziging in de opbouw van veel componenten).
