# De tegel is een kaart die één link is, in een lijst van tegels

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem heeft `Tile`, een kaart die één link is, en `Tile.Grid`, de lijst waarin tegels staan (#616).
  - **De tegel** is een `li` met een `Card` erin: een kop (`h2` tot `h4`, het niveau kiest de pagina) met daarin de link, een regel beschrijving en eventueel een pictogram vóór de tekst.
    De kop is de tekst van de link, dus de naam van de tegel is de naam van de plek, zonder woorden erbij.
  - **De hele tegel is aan te klikken** met één link: een leeg `::after` op de link bedekt de kaart.
    De focusrand staat om de hele tegel, op datzelfde `::after`, en de woorden van de kop hebben er geen eigen.
    Onder de muis krijgt de rand de kleur van een markering, zodat de tegel laat zien dat hij een link is.
  - **Het raster** zet de tegels naast elkaar zover ze passen, elk minstens 15 rem breed, en onder elkaar op een telefoon, zonder media query.
    De tegels in een rij zijn even hoog.
  - **Het pictogram** is een lijnpictogram dat ontbreken kan.
    Het is voor het oog en verborgen voor hulpsoftware, en het is nooit het enige teken van waar de tegel heen gaat.
    `Icon` kreeg er vier bij: `speech` (berichten), `document` (artikelen), `ball` (wedstrijden) en `chart` (bezoek), in dezelfde stijl als de andere.
  - **Het vlak** is het witte van `Card`; er is geen keuze.
- **Waarom:** een startpagina waar de bezoeker een plek kiest, is een lijst met koppelingen die niet zegt wat er te vinden is.
  Een tegel met een kop en een regel doet dat, en blijft één link, dus één Tab-stop, één naam voor een schermlezer en één focusrand.
  `Card` zorgt voor het vlak, de rand en de binnenruimte, zodat een tegel er bij de andere kaarten past en elke verandering daarin vanzelf meegaat.
  Een `ul` zegt aan een schermlezer hoeveel schermen er zijn.
- **Nadeel:** de tekst in een tegel is niet te selecteren, want het `::after` van de link ligt erover.
  Een tegel met een tweede link erin kan niet; dat is de bedoeling, want een tegel is één bestemming.
- **Alternatieven:** de hele tegel in een `a` (de kop, de beschrijving en het pictogram worden samen de naam van de link, die dan lang is en de beschrijving twee keer voorleest bij een lijst van koppen); een kaart met een knop of link eronder (twee Tab-stops voor één plek); een `Card` met `onClick` (werkt niet zonder JavaScript en niet met het toetsenbord); `:has()` om de rand van de tegel te tekenen als de link focus heeft (werkt, maar het `::after` van de link doet hetzelfde zonder een selector van de ouder); een eigen vlak per tegel, zoals `soft` of `warm` (de kleur zegt hier niets).
- **Later:** de koptekst van de tegel is in rust onderstreept, niet alleen onder de muis: zie _Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker_ (17 november 2026).
