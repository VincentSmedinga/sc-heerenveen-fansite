# Onder de bronvermelding staat een zin zolang de redactie gegevens zelf invulde

- **Datum:** 1 november 2026
- **Besluit:** zolang minstens één wedstrijd een markering heeft (een rij in `match_edits`), staat onder de volledige bronvermelding van Wikipedia de zin "Enkele gegevens heeft onze redactie zelf ingevuld of aangepast." (#272).
  De zin is een eigenschap van het onderdeel, `edited`, en staat buiten de uitklap, zodat een bezoeker hem ziet zonder iets te openen.
  Hij staat onder de volledige bronvermelding van `/wedstrijden`, van de statistieken en de spelers, en van de tegenstanders, en nergens anders.
  De korte vorm ("Bron: Wikipedia") op de kaarten van home heeft hem niet.
  De pagina's lezen de vlag uit de gegevens van het seizoen (`MatchData.edited`) of uit `getEditedMatches()`, met dezelfde cache als de wedstrijden zelf.
- **Waarom:** de ingevulde waarden staan op de plek van die van Wikipedia, en de bronvermelding zegt dat de gegevens van Wikipedia komen.
  Dat klopt niet meer helemaal zolang een wedstrijd van de redactie is.
  Een zin die alleen staat zolang het waar is, maakt dat eerlijk zonder dat een bezoeker er iets mee hoeft.
- **Nadeel:** de zin staat bij alle wedstrijden, ook als de invoer één andere wedstrijd betreft, want de vlag geldt voor de hele site.
  De stand komt van Wikipedia en verandert niet mee: hij loopt achter tot Wikipedia de uitslag heeft.
- **Alternatieven:** een zin bij de wedstrijd zelf (een extra regel in elke lijst, en `Match` en `ShortMatch` moeten hem kennen); de zin in de uitklap (een bezoeker ziet hem alleen als hij openklapt); de zin ook op de korte vorm (een lange zin in een kleine kaart op home).
- **Later:** zie _Een pagina met gegevens van Wikipedia heeft één bronvermelding_ (`redactie/`, 11 november 2026): de zin staat in de uitklap in plaats van eronder, en "nergens anders" geldt niet meer voor de korte vorm.
- **Later:** zie _Bezoekers zien de bron van een toegevoegde wedstrijd niet meer apart_ (`redactie/`, 25 december 2026): de zin staat er ook zolang de redactie zelf een wedstrijd toevoegde.
- **Later:** op de pagina van een wedstrijd of een seizoen staat de zin alleen als de redactie daar iets invulde (30 december 2026, _De bronvermelding noemt de bronnen die elke wedstrijd had, en geen jaar beslist_ in `redactie/`).
