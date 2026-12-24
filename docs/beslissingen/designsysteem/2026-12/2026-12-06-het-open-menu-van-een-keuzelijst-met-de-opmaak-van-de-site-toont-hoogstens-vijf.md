# Het open menu van een keuzelijst met de opmaak van de site toont hoogstens vijf en een halve optie

- **Datum:** 6 december 2026
- **Besluit:** het open menu van een `Select` met `hf-select-styled` toont hoogstens vijf en een halve optie (#1982).
  Bij vijf opties of minder is het zo hoog als zijn opties en scrolt het niet.
  Bij zes of meer staat de zesde half in beeld en scrolt het menu.
  - De grens is `--hf-select-list-size` in `select.css`: vijfenhalf keer de hoogte van een optie, plus de opvulling en de rand van het menu.
    De hoogte van een optie is de hoogte van een veld (`--hf-size-control`, of `--hf-size-control-small` bij de kleine maat), of een regel met zijn opvulling als dat meer is.
    Zo groeit de grens mee met de tekstgrootte; alleen de rand van het menu telt in pixels.
  - Het menu krijgt `block-size: calc-size(max-content, min(size, <de grens>))`, en de `min-block-size` rekent met dezelfde grens.
    Een lang menu dat onder het veld past, opent dus onder.
  - De ruimte naast het veld blijft de bovengrens (`max-block-size: stretch` van de browser).
    Bij grote tekst of op een laag scherm wint die ruimte, en staat de laatste optie niet precies half in beeld.
  - De richting en de breedte blijven zoals ze waren, en er is geen JavaScript.
- **Waarom:** met tientallen seizoenen vulde het menu bijna het hele scherm, en scrolde je de pagina en de lijst allebei.
  Vijf opties zijn makkelijker te overzien dan meer, en een halve optie onderaan laat zien dat de lijst verder gaat.
  Eén grens voor elke lengte is voorspelbaar.
  De regel staat in de opmaak van de `Select`, zodat elke lijst met die opmaak hetzelfde doet.
- **Nadeel:** zonder `calc-size()` valt de regel weg, en is het menu weer zo hoog als de ruimte naast het veld.
  Een optie die over meer regels afbreekt, is hoger dan de andere, en dan valt de halve optie anders uit.
- **Alternatieven:** de hoogte van de ruimte naast het veld, zoals het was (te hoog bij een lange lijst).
  Een vaste grens van ongeveer acht opties, die #668 afwees.
  Zes en een halve optie (de eerste wens; vijf zijn makkelijker te overzien).
  Zes opties nog helemaal tonen en pas vanaf zeven scrollen (de grens is dan geen vast getal).
  JavaScript dat het menu bij weinig ruimte altijd op een halve optie laat eindigen (meer code, en zonder hydratatie werkt het niet).
  De grens alleen voor de seizoenskiezer (een latere lijst met dezelfde opmaak doet dan iets anders).
- **Later:** zie _De grens van vijf en een halve optie werkt ook zonder `calc-size()`, de richting niet_ (7 december 2026).
  De grens geldt nu ook zonder `calc-size()`; de rest blijft gelden.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): de seizoenskiezer toont acht en een halve rij, via `--hf-select-list-rows` in `season-picker.css`; de andere keuzelijsten houden vijf en een halve.
