# Page.Body is het raster, met een hoofdkolom en een zijbalk

- **Datum:** 22 oktober 2026
- **Besluit:** `Page.Body` is het raster van een pagina, met twee kolommen: `Page.Main`, hoogstens 48 rem, en `Page.Sidebar`, 24 rem.
  Samen met de 3 rem ertussen zijn ze de hele kolom van de pagina van 75 rem, en ze beginnen in lijn met het logo.
  Heeft een pagina geen zijbalk, dan blijft de rest van de kolom leeg.
  `Page.Main` is altijd de `main`, `Page.Sidebar` een `aside`, en `Page.Body` altijd een `div`.
  Elk kind van een kolom is een cel; `Page.Cell` zet meer dingen in één cel.
  Elke kolom stapelt haar eigen cellen, en `Page.Body` regelt alle witruimte.
  Op een smal scherm staan de kolommen onder elkaar, de hoofdkolom eerst.
  De grens van 80 tekens per regel, die _De inhoud staat in een smallere kolom, met plaats voor een zijbalk_ stelde, vervalt.
- **Hoe:** `Page.Body` is een raster met één spoor van 48 rem, dat krimpt als het scherm smaller is.
  Vanaf 77 rem (48 rem, 3 rem ertussen en 24 rem, met een marge van 1 rem aan beide kanten) komt er een tweede spoor van 24 rem bij.
  De breedte staat in de media query zelf, want een custom property kan daar niet in.
  Elke kolom is een gewoon raster van één spoor, met de witruimte tussen de cellen als `gap`, uit een custom property op `Page.Body`.
  Er zijn twee maten witruimte, tot tokens voor ruimte komen (#19): 3 rem tussen de kolommen, naast elkaar en onder elkaar, en onder de kolommen, en 2 rem tussen de cellen en boven de kolommen.
  Een kind van een kolom heeft `margin: 0`, en in een `Page.Cell` hebben het eerste en het laatste kind geen marge naar buiten.
  De zijbalk staat in de bron na de hoofdkolom, en er is geen `order`, dus de leesvolgorde en de tabvolgorde zijn op elke breedte die van de bron.
- **Waarom:** met twee vaste kolommen bestaat het raster alleen direct in `Page.Body`; een los `Grid` zou daar altijd in staan en dezelfde taak hebben.
  Zo is er één plek voor de opbouw van een pagina en de ruimte tussen de blokken, en hoeft een pagina of een kaart dat niet zelf te regelen.
  Elke pagina heeft dezelfde landmarks, en de layout van de site blijft `Page.Body` maken.
  In een gewoon raster delen cellen in dezelfde rij hun hoogte; met een eigen raster per kolom stapelt elke kolom haar eigen cellen, zoals op de artboards.
  Een subgrid helpt hier niet: een kolom beslaat één spoor van `Page.Body`, dus hij erft er niets bruikbaars van, en met subgrid-rijen zouden de cellen van beide kolommen dezelfde rijen delen, wat we niet willen.
  De projecteigenaar koos na de review van de eerste versie voor kolommen van 48 en 24 rem en voor 3 rem tussen de kolommen en onder de inhoud.
  Een regel lopende tekst telt in 48 rem nu zo'n 96 tekens, meer dan de 80 van WCAG 1.4.8 (niveau AAA).
  De projecteigenaar liet de grens vallen.
  Het lettertype wordt binnenkort groter, en dan telt een regel minder tekens.
- **Alternatieven:** een los component `Grid` in `Page.Body`, dat de kolommen en de witruimte regelt, terwijl `Page.Body` alleen het kader is.
  Of een raster van 12 kolommen met `start` en `span`; flexibeler, maar meer API.
  Of rijen over beide kolommen met cellen die even hoog worden; dan stapelen de kolommen niet los.
  Of meer kaarten in één cel, met de ruimte in de kaart.
  Of de kolom in `Page.Body` laten zoals #73 deed, zonder plek voor een zijbalk.
  Of de tekst in de kolom van 48 rem toch beperken tot 36 rem, zodat de grens van 80 tekens blijft; dat is niet gekozen.
- **Later:** de zijbalk staat tussen 40 rem en 77 rem onder de hoofdkolom, met haar cellen in twee gelijke kolommen (#137).
  Onder 40 rem staan de cellen onder elkaar, en vanaf 77 rem staat de zijbalk naast de hoofdkolom.
  Dat is een tweede raster op `Page.Sidebar` in `page.css`; de volgorde in de bron blijft gelijk en er is geen `order`.
  Een cel die de volle breedte neemt, is er nog niet; of dat nodig is, beslissen we na de proef op Onze bronnen.
- **Later:** zie _Een pagina van 64 rem, met kolommen van 36, 4 en 24 rem_.
  De hoofdkolom is nu 36 rem, met 4 rem ertussen, en de kolommen staan naast elkaar vanaf 56 rem; de zijbalk staat tussen 40 rem en 56 rem onder de hoofdkolom.
  De ruimte tussen de kolommen en onder de kolommen is nu 4 rem, ook onder elkaar, en de 3 rem is vervallen.
- **Later:** zie _De zijbalk kan onder een inleiding beginnen, met benoemde gebieden en een subgrid_.
  `Page.Main` heeft nu de eigenschap `intro`, en met een inleiding is `Page.Main` een subgrid in de rijen van `Page.Body`.
  Een kolom zonder inleiding blijft een eigen raster, zoals hierboven staat.
- **Later:** zie _De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie_.
  De cellen van de zijbalk staan nu standaard onder elkaar; alleen met `split` staan ze, onder de hoofdkolom, in twee gelijke kolommen.
- **Later:** zie _De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat_ (2 november 2026).
  De ruimte in een `Page.Cell` komt nu van de stroom in `utilities/flow.css`, die elk kind ruimte onder zich geeft en het laatste geen; de regel voor het eerste en het laatste kind in `page.css` is weg.
  De ruimte tussen de cellen blijft de `gap` van `Page.Body`.
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.
