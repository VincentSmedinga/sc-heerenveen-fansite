# De plek in een opstelling heeft geen unieke sleutel

- **Datum:** 4 december 2026
- **Besluit:** `place` heeft geen unieke sleutel per wedstrijd en team.
  Bij een gelijke plek beslist het id.
- **Waarom:** de importer past plekken één rij tegelijk aan, en een plek die even dubbel is, mag hem dan niet tegenhouden.
- **Alternatieven:** een unieke sleutel, met een omweg bij het omwisselen van twee plekken.
