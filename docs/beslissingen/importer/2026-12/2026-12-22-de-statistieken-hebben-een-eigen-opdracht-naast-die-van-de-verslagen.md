# De statistieken hebben een eigen opdracht, naast die van de verslagen

- **Datum:** 22 december 2026
- **Besluit:** `import:match-statistics` leest de lijsten en de `-stats`-bestanden uit `THESTATSAPI_FOLDER` en schrijft per wedstrijd één rij in `match_statistics`, met de bron `TheStatsAPI` (#2344).
  Hij koppelt de wedstrijden zoals de opdracht van de verslagen (seizoen, datum, tegenstander, thuis of uit en uitslag, met dezelfde code), en vraagt de API nooit iets.
  Een wedstrijd zonder rij, met een andere uitslag, zonder bestand of met een ongeldig getal slaat hij over, met een regel in het logboek.
  Een getal dat ontbreekt of `null` is, wordt leeg.
- **Waarom:** de statistieken hebben het verslag niet nodig, een draai raakt geen verslag, en de projecteigenaar kan elk apart nakijken.
  Een fout in de statistieken houdt zo de verslagen niet op.
- **Alternatieven:** één opdracht voor beide (een fout in het ene stopt het andere).
