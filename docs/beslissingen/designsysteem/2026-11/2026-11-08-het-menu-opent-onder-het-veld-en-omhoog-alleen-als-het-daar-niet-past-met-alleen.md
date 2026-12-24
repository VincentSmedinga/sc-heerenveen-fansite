# Het menu opent onder het veld en omhoog alleen als het daar niet past, met alleen CSS

- **Datum:** 8 november 2026
- **Besluit:** het open menu van een `Select` met `hf-select-styled` opent onder het veld als de hele lijst daar past, anders boven het veld als de hele lijst daar past, en anders aan de kant met de meeste ruimte, met de hoogte van die ruimte min een marge (#925, dat #689 overneemt).
  Het menu blijft zo hoog als de ruimte aan zijn kant (`max-block-size: stretch` van de browser) en heeft een `min-block-size` van `calc-size(max-content, min(size, <het halve scherm min het veld, min de marges>))`: minstens zo hoog als zijn inhoud, of als de helft van wat naast het veld overblijft als dat minder is.
  Is er onder het veld minder ruimte dan dat, dan past het menu daar niet en gaat de browser door met `position-try-fallbacks`: onder naar links, boven (`flip-block`) en boven naar links.
  `position-try-order: most-block-size` uit #687 vervalt, en de plek over de hele breedte van het scherm ook.
  Er is geen JavaScript.
- **Waarom:** #668 vroeg onder eerst, en de projecteigenaar koos dat opnieuw op 4 november 2026.
  Een kort menu hoort bij een veld in de onderste helft van het scherm onder het veld te staan.
  De eigen stijl van de browser zet `max-block-size: stretch` op het menu, dus het valt nooit buiten zijn gebied en de browser gaat nooit naar de volgende plek; de `min-block-size` laat het daar wel buiten vallen als de ruimte onder te klein is.
  De ruimte onder plus de ruimte boven is het scherm min het veld: is er onder minder dan de helft daarvan, dan is er boven meer, en gaat het menu omhoog.
  Een lijst die nergens past, blijft zo onder het veld als daar de meeste ruimte is, en anders gaat hij omhoog, in beide gevallen met de hoogte van die ruimte.
  Het menu wordt zo nooit eerst op zijn volle hoogte gelegd en daarna verkleind.
  Dat bleek nodig: met `max-block-size: none` zette Chrome (157) het menu daarna soms terug op de bovenkant, zodat de gekozen optie buiten beeld stond.
  JavaScript zou de kant meten bij het openen: meer code, een test erbij, en zonder hydratatie de verkeerde kant.
- **Nadeel:** `calc-size()` is nieuw (Chrome 129); zonder dat valt de regel weg en gedraagt het menu zich als de browser het zelf doet, op de kant met de meeste ruimte.
  Een lijst die nergens past is zo breed als de ruimte aan de kant waar hij groeit, en een veld in het midden met een zeer brede optie krijgt een menu tot de rand van het veld in plaats van het hele scherm.
  De seizoenen zijn kort, dus alleen het verhaal met de lange optie laat het zien.
  De CSS-test telt de plekken en leest de regels.
- **Alternatieven:** `most-block-size` houden (#687; de projecteigenaar wil dat niet).
  `max-block-size: none` met twee plekken die het menu verkleinen (het eerste voorstel in #925: Chrome scrolt de gekozen optie dan soms weg).
  Een vaste `min-block-size: 50dvb` (kiest bij 320 × 256 pixels de kant met minder ruimte).
  JavaScript dat de kant bij het openen meet.
  Een vaste maximumhoogte (zie #668).
- **Later:** de breedte-regels van _Het menu van een keuzelijst met de opmaak van de site blijft binnen het scherm_ gelden nog, behalve de plek over de hele breedte van het scherm.
- **Later:** zie _Het open menu van een keuzelijst met de opmaak van de site toont hoogstens vijf en een halve optie_ (6 december 2026).
  Het menu is nu hoogstens vijf en een halve optie hoog, en de `min-block-size` rekent met die grens; de richting blijft zoals hier.
- **Later:** zie _De grens van vijf en een halve optie werkt ook zonder `calc-size()`, de richting niet_ (7 december 2026).
  De ruimte naast het veld is nu een `max-block-size` met `100%` in plaats van `stretch` van de browser, en geeft dezelfde hoogte.
  De richting blijft zoals hier, en geldt alleen in browsers met `calc-size()`.
