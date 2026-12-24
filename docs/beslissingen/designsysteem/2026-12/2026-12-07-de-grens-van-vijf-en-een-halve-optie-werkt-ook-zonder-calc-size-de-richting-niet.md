# De grens van vijf en een halve optie werkt ook zonder `calc-size()`, de richting niet

- **Datum:** 7 december 2026
- **Besluit:** de grens van vijf en een halve optie krijgt een regel zonder `calc-size()` (#1985).
  Zo houdt ook een browser met `appearance: base-select` maar zonder `calc-size()` hem, zoals Safari 27.2.
  - Het menu krijgt `max-block-size: min(<de grens>, 100% - <de marges>)`.
    `100%` is de ruimte aan de kant van het menu, het vak van `position-area`, en vervangt `max-block-size: stretch` van de browser.
    In Chrome is het menu even hoog als eerst: 208 pixels, en 414 pixels bij tekst op 200% op 360 pixels breed.
  - Zonder `calc-size()` is een lang menu zo hoogstens vijf en een halve optie hoog en scrolt het.
    Een kort menu is zo hoog als zijn opties.
    Het menu blijft binnen het venster.
  - De regel die een lang menu boven het veld laat openen als er onder te weinig ruimte is, blijft alleen in browsers met `calc-size()`.
- **Waarom:** in Safari 27.2 vulde het menu het hele venster en lag het over het veld.
  Safari kent `appearance: base-select`, maar niet `calc-size()`, en liet beide regels met de grens vallen.
  De grens is wat de bezoeker het eerst ziet, en die moet in elke browser met ons menu gelden.
  Een vervanging voor de richting zonder `calc-size()` maakt een kort menu even hoog als een lang, met lege ruimte onder de opties.
- **Nadeel:** in een browser zonder `calc-size()` opent het menu onder het veld, ook als daar weinig ruimte is.
  Het is dan lager dan vijf en een halve optie en scrolt.
  Geen test draait in een echte browser zonder `calc-size()`: de e2e-test zet de twee regels in Chromium terug op hun beginwaarde, en de projecteigenaar kijkt in Safari op acceptatie.
- **Alternatieven:** de opmaak van de site alleen geven aan een browser die ook `calc-size()` kent, zodat Safari zijn eigen lijst toont (Safari verliest dan het pijltje, het vinkje en de kleuren van de site).
  JavaScript dat de hoogte meet bij het openen (meer code, en zonder hydratatie werkt het niet).
  Ook de richting nabootsen zonder `calc-size()` (een kort menu wordt te hoog).
