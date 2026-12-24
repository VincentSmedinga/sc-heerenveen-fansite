# Het menu van een keuzelijst met de opmaak van de site blijft binnen het scherm

- **Datum:** 3 november 2026
- **Besluit:** het open menu van een `Select` met `hf-select-styled` blijft binnen het scherm, aan alle kanten en op elke breedte (#668).
  De regels staan in `select.css`, binnen `@supports (appearance: base-select)`; een gewone `Select` houdt de lijst van de browser.
  - **Breedte:** het menu is minstens zo breed als het veld en groeit mee met de langste optie, tot het scherm min een marge van `--hf-space-xs`.
    Een lange optie breekt af op meer regels (`white-space: normal`, `overflow-wrap: anywhere`), en het menu krijgt geen horizontale schuifbalk.
  - **Kant:** het menu groeit naar rechts vanaf de linkerkant van het veld.
    Past dat niet, dan lijnt het uit met de rechterkant van het veld en groeit het naar links.
    Past ook dat niet, dan neemt het de ruimte tot de rand van het scherm aan de kant waar het groeit.
    Dat is `position-try-fallbacks` met eigen `@position-try`-regels.
    De breedte is `max-content` en krimpt niet tot de ruimte naast het veld, dus de browser ziet dat het menu daar niet past en gaat door naar de volgende regel.
    De minimumbreedte, zo breed als het veld, komt uit de standaardstijl van de browser.
  - **Hoogte en richting:** zie _Het menu opent onder het veld en omhoog alleen als het daar niet past, met alleen CSS_.
    Alleen het menu scrolt (`overscroll-behavior: contain`).
  - **Toetsenbord:** bij het openen staat de gekozen optie in beeld, en de optie met focus scrolt mee bij de pijltjes, Home, End, Page up, Page down en een letter.
    Dat doet Chromium zelf; de test controleert het.
- **Waarom:** het menu was bij een veld aan de rechterkant van de pagina breder dan het scherm: het groeide vanaf de linkerkant van het veld naar rechts en `inline-size` was zo breed als de langste optie (642 pixels in het verhaal met de lange optie), zonder grens.
  Een vaste maat past niet bij elk scherm, elke zoom en elke tekstgrootte; de ruimte op het scherm doet dat wel.
  Een menu dat nooit smaller is dan het veld, wordt niet verward met een ander veld, en een lange optie blijft leesbaar.
- **Nadeel:** een veld in de onderste helft van het scherm opende omhoog, ook als het menu eronder zou passen, omdat `most-block-size` de grootste ruimte koos en niet de eerste die past.
  Een kort menu zat dan boven het veld in plaats van eronder.
  Firefox en Safari zijn niet bekeken; zonder `base-select` houden ze de lijst die ze hebben.
- **Later:** zie _Het menu opent onder het veld en omhoog alleen als het daar niet past, met alleen CSS_.
  De kant en de hoogte van het menu zijn daar vervangen: onder eerst, geen `position-try-order: most-block-size` meer, en de plekken zijn andere dan hier genoemd (er zijn er drie, zonder een plek over de hele breedte van het scherm).
- **Later:** zie _Het open menu van een keuzelijst met de opmaak van de site toont hoogstens vijf en een halve optie_ (6 december 2026).
  Het menu heeft nu wel een vaste grens, in opties en niet in pixels; de rest van de breedte en het scherm blijft gelden.
- **Alternatieven:** precies zo breed als het veld (een lange optie wordt afgekapt of breekt in smalle regels, en het vinkje vraagt zelf ruimte).
  Een vaste maximumhoogte van ongeveer acht opties (een maat die we moeten onderhouden, en op een laag scherm nog te hoog).
  Alleen scrollen binnen het menu, zonder eis aan zoom (laat de zwaarste situatie ongetest).
  Alle keuzelijsten de opmaak van de site geven (een eigen issue).
