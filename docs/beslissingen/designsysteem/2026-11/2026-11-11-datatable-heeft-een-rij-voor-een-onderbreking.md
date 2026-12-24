# `DataTable` heeft een rij voor een onderbreking

- **Datum:** 11 november 2026
- **Besluit:** een rij van `DataTable` kan `gap` zijn (#1099): een verticaal beletselteken (⋮) in de rijkop en lege cellen.
  Een schermlezer slaat het teken over en leest `header`, zoals "niet bij sc Heerenveen".
  De kop van zo'n rij hoeft niet uniek te zijn, en een tabel met een onderbreking kan niet sorteren.
- **Waarom:** de tabel Per seizoen van een speler moet laten zien dat hij tussen twee periodes weg was, zonder dat het teken voorgelezen wordt.
- **Alternatieven:** de rij met `marker` en `note` maken (de kop is dan zichtbaar en moet uniek zijn); een rij met een kop "weg" (zegt niet waarvan).
