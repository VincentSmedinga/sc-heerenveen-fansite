# Drie lichte achtergronden voor de uitkomst van een wedstrijd

- **Datum:** 6 december 2026
- **Besluit:** `--hf-colour-background-outcome-win`, `-draw` en `-loss` zijn de achtergrond van een uitslag in een blokje, met de bestaande tokens van de uitkomst als tekst erop (#1963).
  In licht zijn het green-100, grey-100 en red-100, in donker green-900, blue-800 en red-900.
  De tekst haalt erop 5,35:1 of meer in licht en 6,31:1 of meer in donker.
- **Waarom:** de kleur van de uitkomst alleen op tekst is te stil voor een tabel van 34 uitslagen.
  Een lichte achtergrond laat het patroon zien, en de tekst erop haalt in licht en donker ruim 4,5:1.
- **Alternatieven:** alleen gekleurde tekst, zonder blokje; volle kleuren met witte tekst (te zwaar naast elkaar); de bestaande tokens van een `Tag`.
