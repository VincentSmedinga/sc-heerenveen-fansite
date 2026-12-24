# In Firefox mag de koprij van een tabel alleen onderaan staan

- **Datum:** 14 december 2026
- **Besluit:** we accepteren dat in Firefox de koprij van een tabel soms als laatste op een vel staat, zonder haar eerste rij (#2141).
- **Waarom:** Firefox kent geen `break-after: avoid` en geen `break-before: avoid` voor een koprij en kan haar met CSS niet bij de eerste rij houden.
  Op Speeltijd van de spelers stond de koprij van Alle spelers in 12 van 12 afdrukken onderaan het derde vel, sinds het veld erboven heel blijft.
  Alleen `break-inside: avoid` op de hele tabel hielp, en dan staat de kop van de kaart alleen onderaan en blijft een vel deels leeg.
- **Alternatieven:** de hele tabel bij elkaar houden; elke kop met zijn eerste rij in een extra element zetten (een wijziging in de opbouw van veel componenten).
