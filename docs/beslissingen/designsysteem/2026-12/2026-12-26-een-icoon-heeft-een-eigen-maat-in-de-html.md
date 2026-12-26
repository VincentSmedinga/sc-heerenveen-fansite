# Een icoon heeft een eigen maat in de HTML

- **Datum:** 26 december 2026
- **Besluit:** `Icon` en de zon en maan van `ThemeButton` krijgen op het `svg`-element `width="1em"` en `height="1em"` (#2695).
- **Waarom:** tijdens een deploy kan de stylesheet ontbreken, en een icoon zonder maat is dan zo breed als de pagina.
  Een attribuut is een paar regels, elke CSS-regel wint ervan, en het werkt ook als de stylesheet nooit komt.
- **Alternatieven:** iconen verbergen met een stijl in de pagina en ze in de stylesheet weer tonen; dat vraagt CSS op twee plekken, en zonder stylesheet is het icoon dan weg.
