# Het veld staat rechtop op een telefoon en ligt vanaf een breedte van 40 rem

- **Datum:** 7 november 2026
- **Besluit:** het veld staat rechtop, met sc Heerenveen onderaan, zolang het onderdeel smaller is dan 40 rem.
  Vanaf 40 rem ligt het, met sc Heerenveen links.
  Het onderdeel meet zijn eigen breedte (een container query), niet die van het scherm.
  Bij een formatie met vijf spelers in een rij of vijf rijen passen de namen niet op een smal veld.
  Ze gaan dan weg, en een zin verwijst naar de lijst eronder.
  Op een veld breder dan 36 rem staat "eruit 62'" onder de naam.
  Een lange naam gaat over twee regels met afbreking en eindigt dan op "…".
- **Waarom:** een naam die niet past is slechter dan geen naam, en de lijst blijft altijd beschikbaar.
- **Eigen keuzes bij het bouwen:**
  - de keeper en de rijen van de formatie liggen gelijk verdeeld over de helft van het team, zodat geen rij minder ruimte voor de namen heeft dan een andere.
    Het rechtopstaande veld is 5 bij 11, en de vlakken zijn kleiner (2 in plaats van 2,25 rem) zodra het onderdeel smaller is dan 18 rem.
    Op een telefoon van 320 pixels breed valt dan de naam van een speler niet meer onder de rij eronder.
    Zo smal is er tussen twee rijen ruimte voor één regel naam, dus een lange naam eindigt dan op "…" in plaats van over twee regels te gaan.
  - het liggende veld is 16 bij 9, en 3 bij 2 bij een formatie met een rij van vijf of vijf rijen.
    Een kolom met vijf spelers heeft dan hoogte genoeg voor de namen, die onder de vlakken staan.
    Het ontwerp liet 2 bij 1 zien, waarbij de naam van een speler in een kolom van vier of vijf over het vlak eronder viel.
  - op het liggende veld mag een naam hoogstens zo breed zijn als de ruimte tussen twee rijen, want de rijen staan dan naast elkaar.
- **Alternatieven:** de namen altijd tonen en laten overlappen (ze haken dan in elkaar, en dat leest slechter dan geen naam); een schakelaar om de namen te verbergen (niet in dit issue).
- **Later:** zie _Het veld is zo groot als er teams op staan_ (8 november 2026): staat er één team op het veld, dan is het veld een half veld.
  Rechtop is dat even breed als het hele veld en half zo hoog; vanaf 40 rem is het even hoog als het hele veld en half zo breed, in het midden van de kaart.
- **Later:** zie _Het veld toont altijd de hele naam en wordt op een smal scherm hoger_ en _Elke rij op het veld is even hoog als eerst, en groeit alleen als een naam meer vraagt_ (30 november 2026): het veld verbergt en kapt geen namen meer, en de zin die naar de lijst verwijst is weg.
  Het veld heeft geen vaste verhouding meer: 5 bij 11, 16 bij 9 en 3 bij 2 zijn de maten als alle namen passen.
  Rechtop en liggend, de grens van 40 rem en "eruit 62'" onder de naam blijven.
- **Later:** sinds 13 december 2026 zijn de rondjes op een breed scherm groter, behalve op een veld van hoogstens 18 rem (#2073); zie _Op een breed scherm zijn de rondjes op het veld van een wedstrijd 48 pixels_.
- **Later:** zie _Het liggende veld loopt in een kaart tot de randen en toont namen in vakken van 76 pixels_ (23 december 2026): in een kaart heeft het liggende veld geen zijranden, een naam heeft een vak van hoogstens 76 pixels en de rijen staan verder uit elkaar.
- **Later:** zie _Het kleine veld en de staande opstelling van één team zijn vierkant_ (2 januari 2027, #3082) voor de hoogte van een rechtop half veld.
