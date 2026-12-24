# De rij van de volledigheid staat ook voor een seizoen zonder selectiepagina

- **Datum:** 10 november 2026
- **Besluit:** de beoordeling van de selectie (`squadCompleteness` en `storeCompleteness`) staat in `packages/db` (`squad-completeness.ts` en `store-completeness.ts`), zodat de importer en Beheer haar op dezelfde manier uitrekenen (#1040).
  De import van wedstrijden rekent de rij van het seizoen uit bij elke lezing, niet alleen als er een speler uit een doelpunt bij komt.
  Een rij die niet verandert, wordt niet herschreven.
  Een seizoen met een selectiepagina houdt zijn hogere niveau, want de beoordeling neemt het beste plafond.
- **Waarom:** de beoordeling blijft de enige plek die zegt hoe compleet een lijst is, en de kaart leest haar alleen.
  Voor 2025/26 bestaat geen pagina op Wikipedia (#1037), dus er was nooit een rij, en de kaart verborg 18 bekende spelers.
  Elke lezing, omdat een seizoen dat zijn spelers kreeg vóór deze regel anders pas een rij krijgt bij de volgende speler uit een doelpunt.
- **Alternatieven:** de kaart laat spelers ook zonder rij zien (twee plekken die beslissen); de code in de importer laten en Beheer de importer laten aanroepen (een app die een andere app importeert).
