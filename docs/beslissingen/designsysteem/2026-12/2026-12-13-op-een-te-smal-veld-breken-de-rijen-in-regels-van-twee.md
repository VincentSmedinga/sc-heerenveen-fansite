# Op een te smal veld breken de rijen in regels van twee

- **Datum:** 13 december 2026
- **Besluit:** is het rechtopstaande veld van `MatchPitch` te smal voor de formaties, dan breekt elke rij van drie of meer spelers in regels van hoogstens twee (#2083).
  - Dat geldt voor beide ploegen en voor het halve veld.
    De regels lopen op het scherm van links naar rechts en van boven naar beneden, en een speler die alleen overblijft, staat in het midden.
  - Tussen twee rijen van de formatie is meer ruimte dan tussen twee regels van één rij.
  - In die ruimte staat een korte liggende streep in het midden, een derde van het veld breed, in de kleur van de lijnen van het veld.
    Tussen de twee regels van één rij staat hij niet, en op een veld dat niet breekt ook niet.
    Hij staat ook tussen de doelman en de rij voor hem, en op het halve veld net zo.
    Het is een `li` met `aria-hidden`, dus een schermlezer hoort hem niet.
  - Een rij van twee breekt niet, maar staat in dezelfde twee kolommen als de andere regels.
    Op haar gewone plek raken de merken van de twee spelers elkaar bij tekst op 200%.
  - De grens staat in rem, dus ze volgt de tekstgrootte van de browser: een veld onder 12 rem, of onder 15 rem met vijf of meer spelers in een rij.
    Bij gewone tekst is het veld op 320 pixels 15,75 rem, dus daar verandert niets.
  - Tussen 12 en 13 rem, zoals op 390 pixels met tekst op 150%, steken de merken 0,3 in plaats van 0,4 rem uit, zodat die van twee buren elkaar niet raken.
  - `pitchLayout` geeft elke speler een plek in de regels, en CSS kiest met een container query op de breedte van het veld.
    Er is geen script dat meet, en wat een schermlezer hoort, blijft per ploeg één lijst in de volgorde van de opstelling.
- **Waarom:** de rondjes en merken groeien mee met de tekst, maar het veld wordt juist smaller.
  Met regels van twee groeit alles mee, ligt niets over elkaar en krijgen de namen meer ruimte.
  Met die regels onder elkaar zie je alleen aan de ruimte niet goed waar een rij ophoudt, en daar helpt de streep bij.
  Ook de doelman krijgt er een, want een speler die overblijft, staat net als hij alleen in het midden.
  De streep haalt op het veld minstens 3,6:1 in licht en 6,7:1 in donker.
  Gemeten in Chromium en WebKit op 320, 375 en 390 pixels, met tekst op 150 en 200%.
  De formaties waren 4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 5-3-2, 4-6, 6-3-1, 3-7, 2-7-1 en 4-1-2-1-2.
  Elke speler had alle merken, met korte en met verzonnen lange namen.
  Daar raakt niets elkaar en steekt niets uit het veld.
  Op 390 pixels met tekst op 150% staan 4-3-3 en 4-4-2 in hele rijen.
- **Nadeel:** waar de rijen breken, is het veld ongeveer de helft tot twee derde hoger, en de formatie is minder snel te zien.
  Een formatie met hoogstens drie spelers in een rij breekt bij dezelfde grens als een met vier.
  Een veld van 15 rem of meer breekt niet, ook niet met zes of zeven in een rij, omdat het veld bij gewone tekst niet mag veranderen.
- **Alternatieven:** de rondjes niet laten meegroeien (dan groeit het rugnummer niet, en bij 5 of meer in een rij blijft er overlap); het veld opzij laten schuiven (op een telefoon zie je dan ongeveer de helft, of minder); bij grote tekst een lijst in plaats van het veld (die lijst heeft dan ook alle merken nodig); met een script meten; alleen meer ruimte tussen de rijen, zonder streep; geen streep onder de doelman.
- **Later:** zie _Op het veld bepalen de namen hoeveel spelers naast elkaar staan_ (27 december 2026, #2765): de vaste regels van twee zijn vervallen.
  Een linie loopt door als de namen niet passen.
  De korte streep staat er nog, op een veld onder dezelfde grens.
- **Later:** zie _Secundaire tekst op het gras is een stap donkerder_ (2 januari 2027, #3082): de streep heeft de kleur van secundaire tekst op het gras, niet die van de veldlijnen, en haalt 4,5:1.
