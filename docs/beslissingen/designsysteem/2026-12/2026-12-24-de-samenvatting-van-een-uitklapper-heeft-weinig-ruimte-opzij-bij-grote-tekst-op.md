# De samenvatting van een uitklapper heeft weinig ruimte opzij bij grote tekst op een smal scherm

- **Datum:** 24 december 2026
- **Besluit:** in een venster smaller dan 20em krijgt de samenvatting van een `Disclosure` met een rand een halve `--hf-space-xs` aan de zijkanten, zoals een lijst met lijnen erin al had (#2498).
- **Waarom:** op 320 pixels met 200% tekst brak "Toon de cijfers" midden in een woord.
  Met gewone tekst is er niets veranderd, want dan is 320 pixels niet smaller dan 20em.
- **Alternatieven:** de pijl op een eigen regel (de uitklapper ziet er dan anders uit); een kortere tekst op de knop (verandert de knop voor iedereen).
