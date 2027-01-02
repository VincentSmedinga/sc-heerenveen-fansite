# Het veld is zo groot als er teams op staan

- **Datum:** 8 november 2026
- **Besluit:** `MatchPitch` (#901) tekent het veld zo groot als er teams op staan.
  Een team staat op het veld als zijn formatie bij zijn elf spelers past.
  Staan beide teams erop, dan is het veld het hele veld.
  Staat er één team op, dan is het veld de helft van dat team, op dezelfde schaal als het hele veld en uitgesneden uit het hele veld.
  De spelers hebben dus dezelfde maat en afstand, en de middenlijn ligt aan de rand met de helft van de middencirkel.
  Rechtop is het halve veld even breed als het hele veld en half zo hoog, met sc Heerenveen onderaan of de tegenstander bovenaan.
  Vanaf 40 rem is het even hoog als het hele veld en half zo breed, in het midden van de kaart, met sc Heerenveen links of de tegenstander rechts.
  Staat geen team op het veld, dan is er geen veld, geen regel met teams en geen uitleg van de merken, en "Opstelling als lijst" staat open.
  Boven het veld staat alleen het team dat erop staat.
  Een team dat is meegegeven maar niet op het veld staat, krijgt één zin onder het veld.
  Heeft het geen formatie, dan luidt die: "Van `<team>` hebben we de formatie niet; de spelers staan in de lijst hieronder."
  Past de formatie niet bij de spelers, dan luidt die: "Voor `<team>` past de formatie niet bij de spelers; de lijst hieronder toont de opstelling."
  Een team dat de site niet meegeeft, krijgt geen zin van het onderdeel.
- **Waarom:** een lege helft of een leeg veld zegt niets en neemt ruimte in op een telefoon.
  Op dezelfde schaal blijven de namen leesbaar en hoeft de plaats van een speler niet opnieuw te worden uitgerekend.
  Een naam zonder veld erbij suggereert dat er iets te zien is, en "past niet bij de spelers" is onwaar voor een formatie die er niet is.
  Zonder veld is de lijst het enige wat er te zien is, en de merken uit de uitleg staan er niet.
- **Eigen keuzes bij het bouwen:**
  - de strepen en lijnen van het halve veld zijn die van het hele veld, met alleen het doel aan het eind van de helft.
    `pitchSpots` rekent de plaatsen van een halve helft uit met een extra waarde `half`, zodat de afstanden dezelfde zijn als op het hele veld.
  - op het liggende halve veld staat "eruit 62'" onder de naam, net als op het hele veld, ook al is het veld zelf smaller dan 36 rem.
- **Alternatieven:** het halve veld over de hele breedte uitrekken (de lijnen vervormen en het veld wordt groter dan het hele veld); een lege helft laten staan met een zin erin; beide teams boven het veld laten staan; één zin voor alle gevallen; de lijst dichtgeklapt laten.
- **Later:** zie _Een half veld heeft rechte hoeken op de middenlijn_ (8 november 2026): de twee hoeken van het halve veld op de middenlijn zijn recht.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ (30 november 2026): "Opstelling als lijst" bestaat niet meer.
  Een team dat niet op het veld staat, heeft zijn zin, kop en spelers direct onder het veld.
- **Later:** zie _Elke rij op het veld is even hoog als eerst, en groeit alleen als een naam meer vraagt_ (30 november 2026): de functie heet nu `pitchLayout` en heeft geen waarde `half` meer, want de indeling van een team is op het hele en het halve veld dezelfde.
- **Later:** zie _Het liggende veld loopt in een kaart tot de randen en toont namen in vakken van 76 pixels_ (23 december 2026): liggend staat het halve veld links tegen de rand, met de wissels ernaast.
- **Later:** zie _De uitleg van de merken noemt de uitblinker, ook zonder team op het veld_ (29 december 2026, #2914): met een uitblinker staat er ook zonder veld een uitleg, met alleen die regel.
- **Later:** zie _Op het veld staat alleen het teken achter de naam, en de uitleg noemt het_ (29 december 2026, #2928): zonder veld is er ook voor de uitblinker geen uitleg.
- **Later:** zie _Het kleine veld en de staande opstelling van één team zijn vierkant_ (2 januari 2027, #3082): rechtop is een half veld niet meer half zo hoog als het hele.
  Welk veld bij welke teams hoort, blijft gelden.
