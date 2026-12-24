# De rij van de gespeelde score zegt "uitslag" alleen voor een schermlezer

- **Datum:** 4 december 2026
- **Besluit:** in de lijst "Meest voorspelde eindstanden" van `PredictionCrowd` staat het woord "(uitslag)" niet meer zichtbaar achter de gespeelde score (#1946).
  Het staat er nog wel voor een schermlezer (`hf-visually-hidden`), die "1–3 (uitslag), 0" hoort.
  Zichtbaar is de rij gemarkeerd met de band en de vette score.
  De regel met winst, gelijk en verlies houdt "(uitslag)" zichtbaar.
- **Waarom:** de naam van een rij in `BarList` heeft een smalle kolom, en "(uitslag)" ging daar op een tweede regel, op een telefoon en op een bureaublad.
  Daardoor werd de gemarkeerde rij hoger dan de andere.
  De vette score is een teken dat geen kleur is, dus kleur blijft niet het enige teken.
- **Alternatieven:** het woord zichtbaar houden (de rij breekt); een bredere kolom voor de naam (de staven worden korter in elke `BarList`); het woord helemaal weglaten (een schermlezer hoort dan niet welke rij de uitslag is).
