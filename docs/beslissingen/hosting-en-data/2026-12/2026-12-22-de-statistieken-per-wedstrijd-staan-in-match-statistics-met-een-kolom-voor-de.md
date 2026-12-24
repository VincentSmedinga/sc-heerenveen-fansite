# De statistieken per wedstrijd staan in `match_statistics`, met een kolom voor de bron

- **Datum:** 22 december 2026
- **Besluit:** de statistieken uit de bestanden van TheStatsAPI staan in `match_statistics`, met één rij per wedstrijd en een kolom `source` (`Oude fansite` of `TheStatsAPI`).
  Een rij heeft een kolom voor en een tegen, vanuit sc Heerenveen, voor hoekschoppen, buitenspel, overtredingen, balbezit, schoten, schoten op doel, grote kansen en verwachte doelpunten (xG, twee decimalen).
  Alle getallen mogen leeg zijn, ook de zes die de tabel al had.
  Leeg betekent "niet bekend", nooit 0.
  De rijen die er waren, houden hun getallen en krijgen de bron `Oude fansite` (#2344).
- **Waarom:** de wedstrijdpagina moet de bron en de licentie kunnen noemen, zoals bij de verslagen, en een wedstrijd heeft één rij.
  In de bestanden ontbreekt in 16 wedstrijden het buitenspel en in 108 de xG, en een 0 zou beweren dat er niets was.
  Een rij weglaten als één getal ontbreekt, zou de andere getallen kosten.
- **Alternatieven:** een nieuwe tabel naast de oude (twee plekken waar de pagina moet kijken); de bron afleiden uit de datum (breekt zodra er een bron bij komt); een kolom zonder lege waarden, met 0 voor "niet bekend" (valse nullen).
- **Keuze bij het bouwen:** `source` is een `varchar(20)` met een controle op de twee bronnen, en geen enum, want een enum geeft een rij zonder bron stilzwijgend zijn eerste waarde.
