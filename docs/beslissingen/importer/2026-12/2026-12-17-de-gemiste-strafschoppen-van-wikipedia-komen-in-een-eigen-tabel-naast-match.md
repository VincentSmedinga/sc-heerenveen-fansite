# De gemiste strafschoppen van Wikipedia komen in een eigen tabel, naast `match_incidents`

- **Datum:** 17 december 2026
- **Besluit:** de importer bewaart een gemiste strafschop die een pagina van Wikipedia noemt in `match_penalty_misses` (#408).
  Een rij heeft de wedstrijd, de kant van de nemer (`ours`), de naam zoals de pagina hem schrijft, de pagina en de persoon als we die kennen, de minuut en de reden zoals de pagina haar schrijft.
  De importer leest ze waar hij de doelpunten leest: de velden `goals1` en `goals2` van de wedstrijden op de seizoenspagina's, de bekerpagina's en de pagina's van de play-offs (`{{Penmis|<reden>|<minuut>}}`), en de blokken `football box` van 2007/08 tot en met 2009/10 (`{{penmiss}} 58'`).
  Een strafschop in een strafschoppenserie (`penalties1` en `penalties2`) is er geen: de kaart Strafschoppen telt een serie niet.
- **Waarom:** `match_incidents` vraagt een opstelling om aan te hangen, en van 2007/08 tot en met 2024/25 hebben we geen wedstrijdverslagen.
  Het zijn weinig strafschoppen, maar ze zijn echt, en Wikipedia schrijft ze al op.
- **Alternatieven:** een opstelling verzinnen om aan te hangen; de gemiste strafschoppen alleen uit verslagen halen, wat de strafschoppen van Wikipedia weggooit.
