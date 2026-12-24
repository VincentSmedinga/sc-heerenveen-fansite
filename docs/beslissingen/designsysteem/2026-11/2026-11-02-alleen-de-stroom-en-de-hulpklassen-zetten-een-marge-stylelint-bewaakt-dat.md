# Alleen de stroom en de hulpklassen zetten een marge; stylelint bewaakt dat

- **Datum:** 2 november 2026
- **Besluit:** stylelint weigert in de CSS van het designsysteem `margin`, `margin-block`, `margin-block-start` en `margin-block-end` met een andere waarde dan `0`, behalve in `flow.css` en `space-end.css` (#653).
  De CSS van de documentatie (`docs/docs.css`) valt erbuiten.
  De ruimte tussen de eigen delen van een onderdeel komt van `gap`.
  Een marge die moet blijven, zoals een negatieve marge voor een focusrand, staat in een commentaar dat de regel voor die ene regel uitzet, met de reden.
  `padding-block` is alleen de binnenruimte van een vlak met een zichtbare rand of achtergrond, of van iets om aan te klikken, en nooit ruimte naar een buur.
  De reviewer kijkt dat na.
- **Waarom:** een regel die een machine controleert, blijft gelden zonder dat iemand eraan denkt.
  stylelint zit al in het project, en `reportNeedlessDisables` meldt een uitzondering die niet meer nodig is.
  Of een marge op de buitenkant van een onderdeel staat of op een deel ervan, kan stylelint niet zien.
  Daarom geldt de regel voor elke marge.
- **Hoe:** de regel is `declaration-property-value-allowed-list` in `stylelint.config.js`, met `null` voor de twee bestanden en voor de documentatie.
- **Alternatieven:** alleen een marge op de buitenkant van een onderdeel weigeren (stylelint ziet niet welk element dat is).
  Een test in Vitest met een lijst van bestanden (meer code voor hetzelfde).
  Ook `padding-block` weigeren (een kaart, een knop en een tabelcel hebben het nodig).
