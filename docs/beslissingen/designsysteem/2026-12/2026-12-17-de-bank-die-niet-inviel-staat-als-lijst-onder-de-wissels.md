# De bank die niet inviel staat als lijst onder de wissels

- **Datum:** 17 december 2026
- **Besluit:** `MatchSubstitutes` krijgt de optionele eigenschap `bench` met de spelers die op de bank zaten en niet inviellen, elk met rugnummer en naam (#855).
  Ze staan in dezelfde kaart onder de wissels van hun team, in een lijst met een eigen label "Op de bank" in kleine tekst en zonder kop.
  Elke regel is het rugnummer en de naam, zoals bij een wissel, en een link naar de pagina van de speler als hij er een heeft.
  Er is geen stip, geen boog en geen minuten, want hij speelde niet.
  De volgorde is die van het rugnummer, laag naar hoog, en een speler zonder nummer staat onderaan in de volgorde van het verslag; de pagina zet ze zo neer (`buildMatchPage`), het onderdeel houdt de volgorde die het krijgt.
  Een schermlezer hoort een lijst "Op de bank `<team>`" met één zin per speler, "Jan Jansen, rugnummer 12", en zonder het woord rugnummer als er geen is; het label en de tekening zijn voor hem verborgen.
  Zonder de eigenschap, of met een lege lijst, is de uitvoer gelijk aan die van eerst: er is geen label en geen zin als "Geen spelers op de bank".
  Heeft een team alleen een bank, dan staat "Geen wissels." erboven en de lijst eronder.
- **Waarom:** het verslag legt de bank al vast, en een speler op de bank hoort bij het verhaal van de wedstrijd.
  Bij de meeste wedstrijden kennen we de bank niet, dus een zin als "Geen spelers op de bank" zou daar onjuist zijn.
  Een stip met een lege ring zou een speler die niet speelde op een wisselaar laten lijken.
- **Alternatieven:** de bank alleen in Beheer houden; een zin als "De bank is niet bekend", die overal zou staan; de stip met een lege ring.
- **Later:** zie _Wie op de bank bleef, staat zonder eigen kopje in de lijst van de wissels_ (23 december 2026): het label "Op de bank" en de aparte lijst zijn weg.
