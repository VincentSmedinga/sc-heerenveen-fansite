# Een eigen component naast MatchPitch

- **Datum:** 28 november 2026
- **Besluit:** het veld met de lijst is een eigen component, `PitchSketch`, dat de tekening van het veld met `MatchPitch` deelt, en `PickList.Strip` verdwijnt (#1715).
  - De lijnen staan in `PitchLines`, en het gras, de rand en de lijnen komen uit `match-pitch.css`.
    `pitch-sketch.css` draait ze alleen een kwartslag.
  - Het component weet niets van de regels van Fjouwer: het toont de plekken die het krijgt.
- **Waarom:** formaties, wissels en de legenda van `MatchPitch` horen niet bij vier gekozen spelers, en Fjouwer was de enige die de tegels gebruikte.
- **Alternatieven:** een variant van `MatchPitch`; `PickList.Strip` laten staan zonder gebruik.
