# `ShowAll` kan een zin tonen zolang hij dicht is

- **Datum:** 26 december 2026
- **Besluit:** `ShowAll` heeft `closedNote`, een zin tussen de lijst en de knop over wat de dichte lijst weglaat (#2653).
  Hij staat er niet als de lijst open is, zonder JavaScript en op papier, want dan staan alle regels er.
  Met `shown` op 0 verbergt `ShowAll` het hele blok, ook de kolomkoppen en de legenda.
- **Waarom:** een ranglijst zegt over een grote groep op een gedeelde plaats een zin, en die klopt niet meer als de knop de namen toont.
- **Alternatieven:** de zin in de tekst van de knop (dan staat hij niet op de afbeelding van een kaart); een `Disclosure` om de hele tabel (dan is het geen lijst met een knop meer).
