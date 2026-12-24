# Een tijd is overal "20:00", zonder "uur", uit één functie

- **Datum:** 16 december 2026
- **Besluit:** elke tijd op een pagina, in een mail en in Beheer is geschreven als "20:00", zonder "uur", ook in een zin (#2169).
  In een zin met de datum voluit staat er "om" voor.
  Eén functie schrijft die vorm, `formatTime` in `packages/shared/src/time.ts`, in Nederlandse tijd.
  De naam van een uur ("14 uur") en een duur ("1 uur 12 min") houden "uur".
- **Waarom:** de code volgt de schrijfwijzer: de meeste pagina's schreven al zo, en twee vormen voor dezelfde aftrap verwarren.
  Eén functie houdt de vorm gelijk.
- **Alternatieven:** de schrijfwijzer aanpassen, zodat een zin "20.00 uur" mag zeggen en een lijst "20:00"; alleen de pagina's voor bezoekers aanpassen, en Beheer later in een verzameling kleine vondsten.
