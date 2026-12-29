# Een verschil tussen twee bronnen over de gegevens krijgt een rij per gegeven

- **Datum:** 29 december 2026
- **Besluit:** bij een verschil tussen twee bronnen over de wedstrijdgegevens toont de kaart een rij per gegeven dat verschilt, met daaronder de volledige regels (#2868).
  De import bewaart daarvoor de gegevens van beide bronnen in `proposal`, zoals bij een verschil met Wikipedia.
  Kan een verschil niet in delen worden gesplitst, zoals een verschil dat al wachtte, dan staat de ene rij er zonder "Alle gegevens" of "Alle doelpunten".
  Dat geldt ook voor de mail, die dezelfde rijen toont (`conflictRows`).
- **Waarom:** de kaart heeft een tabel zodat je niet twee volledige regels hoeft te vergelijken (#2854).
  Zonder de delen stonden dezelfde twee regels er twee keer.
- **Alternatieven:** de ene rij houden en alleen "Alle gegevens" weglaten.
