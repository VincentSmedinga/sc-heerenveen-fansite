# Een knop naar boven in de footer, alleen op lange pagina's, en alleen met CSS

- **Datum:** 27 oktober 2026
- **Besluit:** de footer heeft een ronde knop "Naar boven", in de stijl van de themaknop, die er alleen is als de pagina meer dan twee vensterhoogtes hoog is.
  Dat is dezelfde regel als: de pagina kan meer dan één vensterhoogte scrollen.
  Het is CSS (een scroll-gestuurde animatie op `visibility`), zonder JavaScript, en een browser zonder die functie toont de knop altijd.
  De knop staat rechts in de footer en als laatste in de code, zodat het toetsenbord hem bereikt nadat de pagina naar beneden is gescrold.
- **Waarom:** de footer is waar je naartoe komt na een lange pagina, en daar wil je terug naar boven.
  De knop is er alleen als dat nuttig is, dus niet op een korte pagina waar hij niets doet.
  Een scroll-gestuurde animatie heeft geen script, geen flits bij het laden en volgt het formaat van het venster.
  `visibility: hidden` houdt hem uit de Tab-volgorde en weg bij een schermlezer.
- **Alternatieven:** JavaScript meet de hoogte van de pagina (meer code en een flits voor het script draait).
  De knop altijd tonen (ook waar hij niets doet).
  Een knop die vastzit aan een hoek van het scherm (kan over de inhoud en de balken van de browser liggen).
