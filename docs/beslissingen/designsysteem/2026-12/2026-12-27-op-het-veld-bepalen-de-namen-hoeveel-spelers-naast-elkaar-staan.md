# Op het veld bepalen de namen hoeveel spelers naast elkaar staan

- **Datum:** 27 december 2026
- **Besluit:** op het rechtopstaande veld van `MatchPitch` en `SeasonPitch` blijft een naam heel (#2765).
  - Een speler is minstens zo breed als het langste woord van zijn naam, en als zijn rondje met de merken.
  - Past een linie van de formatie niet naast elkaar, dan loopt ze door op een volgende regel, in dezelfde volgorde.
    Er zijn geen vaste regels van twee meer.
  - Alleen een woord dat breder is dan het veld breekt, met een koppelteken waar de browser dat kan.
  - Tussen twee linies is meer ruimte dan tussen twee regels van één linie.
    Op een veld onder 12 rem, of onder 15 rem met vijf of meer spelers in een linie, staat daar ook een korte streep.
    De regels van één linie staan dicht op elkaar.
    De hoogte die het veld een linie geeft, geldt voor de linie als geheel en niet voor elke regel.
  - Op een veld van een seizoen onder 12 rem is een rondje 2,5 rem, met een dunnere ring.
    Het getal houdt zijn grootte.
  - "Heerenveen" boven het veld en de woorden van de uitleg van een seizoen gaan onder hun teken als ze er niet naast passen.
  - Liggend verandert het veld niet, en een schermlezer hoort per ploeg dezelfde lijst als eerst.
- **Waarom:** met grote tekst op een telefoon braken lange namen midden in het woord, ook met twee spelers naast elkaar.
  Nu krijgt elke naam de ruimte die hij nodig heeft, zonder script dat meet.
  Gemeten in Chromium op 320 en 390 pixels, met tekst op 100 en 200%, met 4-3-3, 4-4-2, 4-2-3-1 en 5-3-2.
  Met elf lange namen uit onze gegevens breekt geen naam, valt niets over elkaar en schuift de pagina niet opzij.
- **Nadeel:** met grote tekst is het veld veel langer.
  Met die lange namen is het veld van een wedstrijd op 320 pixels en tekst op 200% ongeveer 3000 pixels hoog.
  Dat van een seizoen is dan ongeveer 1800 pixels.
  Ook met gewone tekst kan een linie met lange namen op twee regels komen, en is de formatie minder snel te zien.
  Met vijf spelers in een linie loopt die op een seizoensveld van 320 pixels door.
- **Alternatieven:** rugnummers op het veld en de namen eronder; bij grote tekst een lijst in plaats van het veld; Nederlandse woordafbreking (breekt een naam alsnog); namen die niet meegroeien met de tekst (dat mag niet volgens WCAG 1.4.4); de vaste regels van twee houden.
- **Later:** zie _Op het veld van een seizoen staat een linie die niet past in twee helften_ (27 december 2026, #2788): op een veld van een seizoen loopt een linie van vier of meer niet meer speler voor speler door.
  Daar is de ruimte naast een naam op een smal veld weg, en staat de korte streep met vijf in een linie onder 24 rem.
  Op het veld van een wedstrijd blijft alles zoals hier.
