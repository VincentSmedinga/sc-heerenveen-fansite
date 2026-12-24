# Tabelcijfers in de keuzelijst met seizoenen

- **Datum:** 8 november 2026
- **Besluit:** het veld, het open menu en de opties van een `Select` met `hf-select-styled` gebruiken `font-variant-numeric: tabular-nums`.
  Het is een regel in `select.css`, niet in een algemene stijl.
- **Waarom:** het lettertype heeft proportionele cijfers als standaard, en daarin is een 1 veel smaller dan een 0 of een 2.
  Seizoenen als 1996/97 zijn zo merkbaar smaller dan 2004/05 en staan in de lijst onder elkaar scheef.
  De projecteigenaar wil dat ze even breed zijn, en vond dat de regel in #925 (eerst als proportioneel opgeschreven) het omgekeerde deed.
- **Alternatieven:** proportionele cijfers (het eerste voorstel in #925: gaten bij de 1 en wisselende breedte per seizoen).
  De cijfers van het hele lettertype tabelcijfers maken (raakt alle tekst).
