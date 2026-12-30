# De regel onder aan een kaart is `Card.Note`

- **Datum:** 30 december 2026
- **Besluit:** de regel onder aan de kaart wordt `Card.Note` in het designsysteem, naast `Card.Row` en `Card.Strip`.
  `DataLine` blijft in de site, maakt de zinnen en toont ze met `Card.Note`.
  - Een kaart heeft hoogstens één zo'n regel, ook "Punten: …" staat erin.
  - `apps/site/src/card-notes.test.ts` leest de bron van de site.
    Hij faalt op twee regels in één kaart en op een met de hand geschreven kleine alinea aan het eind.
    Uitzonderingen staan in de test, met de reden.
    Beheer toetst hij niet.
- **Waarom:** de goede vorm is dan de makkelijke, en de stijl staat op één plek.
- **Alternatieven:** een eigenschap `note` op `Card` (de link en de balk zijn gewone inhoud van de kaart, dus de regel zou eronder komen); `DataLine` zelf verhuizen (de zinnen over onze gegevens horen bij de site); alleen Gegevens tonen aanvullen.
- **Later (30 december 2026):** `card-notes.test.ts` leest ook de kaarten van het designsysteem (#2958).
