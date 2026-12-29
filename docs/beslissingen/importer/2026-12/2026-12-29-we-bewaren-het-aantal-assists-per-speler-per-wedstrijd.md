# We bewaren het aantal assists per speler per wedstrijd

- **Datum:** 29 december 2026
- **Besluit:** de importer bewaart per wedstrijd hoeveel assists elke speler van ons gaf volgens de bestanden van TheStatsAPI, ook als we het doelpunt niet weten (#2840).
  Een eigen opdracht, `import:match-assists`, schrijft de aantallen in `match_reported_assists`, per wedstrijd en speler.
  Ze verandert verder niets, ook niet aan een verslag dat een redacteur opsloeg.
- **Waarom:** een totaal hoeft niet te weten bij welk doelpunt een assist hoort, en zonder de aantallen missen de spelers 153 assists van 2020/21 tot en met 2025/26.
  De rij hangt aan de wedstrijd en de speler, niet aan het verslag, dus ze blijft als een redacteur het verslag opslaat.
- **Alternatieven:** de assists weglaten, zoals eerst; ze over de doelpunten verdelen, wat een gok is; de opdracht van de verslagen ze laten schrijven, die ook spelers aanmaakt en eigen verslagen vervangt.
- **Later:** de tabel heet sinds #2919 `match_source_assists`; zie _De tabellen van de wedstrijdgegevens krijgen in één keer hun nieuwe naam_.
