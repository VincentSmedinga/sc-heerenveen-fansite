# `CardColumns` geeft met `lead` één kaart een eigen kolom

- **Datum:** 25 november 2026
- **Besluit:** `CardColumns` krijgt de optie `lead`: een kaart die in de code eerst staat en de eerste kolom voor zich alleen heeft (#1654).
  De andere kaarten staan ernaast in een eigen raster, met twee kolommen vanaf 52 rem en één vanaf 28 rem, even breed als zonder `lead`.
  Onder 28 rem staat alles onder elkaar.
  Grid lanes geldt alleen voor het raster met de andere kaarten.
- **Waarom:** een kaart die veel langer is dan de andere maakt in een raster per rij grote gaten.
  Een eigen raster houdt de hoogte van die kaart buiten de rijen van de andere.
- **Alternatieven:** de eerste kaart over alle rijen laten lopen (het aantal rijen moet dan in de CSS staan, en de extra hoogte kan over de rijen verdeeld worden); twee `CardColumns` in een eigen indeling op de site (een tweede manier om hetzelfde te doen, met breedtes die niet vanzelf gelijk zijn).
