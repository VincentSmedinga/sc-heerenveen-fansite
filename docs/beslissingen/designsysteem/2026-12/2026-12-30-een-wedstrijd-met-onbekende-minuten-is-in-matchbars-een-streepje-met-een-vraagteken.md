# Een wedstrijd met onbekende minuten is in `MatchBars` een streepje met een vraagteken

- **Datum:** 30 december 2026
- **Besluit:** een wedstrijd die een speler speelde, maar waarvan we zijn minuten niet kennen, is in `MatchBars` een streepje van 2 pixels in de toon van zijn rol, met een vraagteken erboven in dezelfde kleur.
  In de plaats geef je daarvoor `height: null`.
  De legenda heeft er het woord "Minuten onbekend" bij, met hetzelfde teken in de tekstkleur.
  Een wedstrijd zonder opstelling blijft een grijze lijn met een vraagteken.
  Het verschil zit in de kleur van de toon, in de lengte van de lijn en in het woord in de legenda.
- **Waarom:** onbekend is nooit nul, en een streepje alleen leest als een paar minuten.
  _Gegevens tonen_ geeft voor één onbekende wedstrijd een vraagteken.
  De toon blijft zo zeggen of de speler inviel, gewisseld werd of werd weggestuurd.
- **Alternatieven:** een gearceerde staaf over de volle hoogte (op plaatsen van een paar pixels een vlek, zie _Een wedstrijd zonder opstelling is in `MatchBars` een grijze lijn met een vraagteken_); een volle staaf (leest als de hele wedstrijd); niets tekenen (leest als niet gespeeld).
