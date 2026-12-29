# Kaarten in een raster binnen een kolom staan 2 rem uit elkaar

- **Datum:** 25 november 2026
- **Besluit:** een raster van kaarten binnen een kolom gebruikt dezelfde ruimte als het raster van de pagina, `--hf-space-xl` (2 rem) (#1645).
  Dat geldt voor `OpenGameCards`, `KeyFigures`, `QuestionCard.Grid` en `Tile.Grid`; `CardColumns` deed het al.
  `SideBySide` blijft zoals het is: het zet twee delen van één taak naast elkaar en is geen raster van kaarten.
- **Waarom:** de kaarten zien er zo uit als de andere kaarten die naast elkaar staan.
- **Alternatieven:** een rij kleine kaarten dichter bij elkaar houden, met 0,5 of 1 rem.
- **Later:** zie _`JumpBar` brengt je naar de delen van een lange pagina, en `SideBySide` is weg_ (20 december 2026): `SideBySide` bestaat niet meer.
- **Later:** zie _Tussen twee kaarten staat overal de extra grote ruimte, onder en naast elkaar_ (29 december 2026): dat geldt nu overal tussen twee kaarten, ook onder elkaar in een cel.
