# `TopScorersTable` sorteert op doelpunten en minuten per doelpunt

- **Datum:** 23 december 2026
- **Besluit:** `TopScorersTable` krijgt `showMinutesPerGoal` en een getal `minutesPerGoal` bij elke speler (#2484).
  Met de optie zijn beide cijferkolommen te sorteren, met de knoppen, pijlen en melding van `DataTable` (`sortRows`, `nextSorting`).
  De tabel begint op doelpunten, en bij minuten per doelpunt komt eerst het laagste getal.
  Een speler zonder cijfer staat altijd onderaan, de plaats is het nummer van de rij en een geopende rij blijft open.
  Zonder script zijn de koppen gewone tekst.
  De sorteerknop en zijn pijl komen uit `data-table.css`, ook voor deze tabel.
- **Waarom:** de rijen die opengaan staan in `TopScorersTable`, en `DataTable` kent die niet.
  Zonder de optie verandert er niets aan de andere lijsten.
- **Alternatieven:** `DataTable` rijen laten openklappen (een veel grotere wijziging aan een gedeeld onderdeel); een nieuw onderdeel (twee keer dezelfde rijen).
- **Later:** zie _De doelpuntenmakers van een seizoen delen plaatsen, ook als de kaart sorteert_ in `site/` (25 december 2026, #2611): de plaats volgt de kolom die sorteert en is niet meer het nummer van de rij.
