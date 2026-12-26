# De pagina Matchwinnaars toont elke speler met zijn zeges, en de kaart linkt er altijd heen

- **Datum:** 13 december 2026
- **Besluit:** `/spelers/doelpunten/alle/matchwinnaars` toont elke speler die een zege besliste, in een `TopScorersTable` met de jaren bij de club (#2060).
  - Elke rij klapt open en toont de zeges van de speler, de nieuwste bovenaan: de datum met het jaar, de competitie, de wedstrijd en de minuut.
    **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ in `designsysteem/` (13 december 2026, #2087): eerst de wedstrijd, dan de datum zonder dag van de week, de competitie, de minuut en de stand.
  - Alle zeges staan in de HTML van de server, ook als niemand een rij opent.
    Zonder JavaScript zie je alle spelers, en gaan de rijen niet open.
  - De kaart Matchwinnaars van alle seizoenen houdt de top 5 en de regels eronder.
    De uitklapper "Toon de wedstrijden" vervalt, en de kaart eindigt altijd met de link naar de pagina als er een speler op staat, ook bij één ("De matchwinnaar").
  - De kaart van een enkel seizoen verandert niet.
- **Waarom:** de kaart had alleen de wedstrijden van de top 5, en de hele ranglijst was nergens te zien.
  De zeges staan alleen nog op de nieuwe pagina, dus de link mag niet ontbreken bij weinig spelers.
  Aan de datum zie je niet of het een beker- of een Europese wedstrijd was.
- **Alternatieven:** één lijst van alle beslissende doelpunten zonder ranglijst; de uitklapper houden bij weinig spelers; de wedstrijden pas ophalen als een rij opengaat.
- **Keuzes bij het bouwen** (13 december 2026):
  - De regel onder de kop telt de spelers, niet de zeges.
    Zonder een bekend beslissend doelpunt staat er onder de kop geen regel.
    De kaart heeft dan haar zin met de regel over de gegevens eronder, zoals op de themapagina.
  - Het verborgen bijschrift van de tabel noemt de competities en het eerste seizoen.
- **Later:** zie _Een lijstpagina heeft het adres van haar thema met één Nederlands woord, ook als ze alle seizoenen telt_ (13 december 2026, #2076): de pagina staat op `/spelers/doelpunten/matchwinnaars`.
- **Later:** zie _Een matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd_ en de beslissingen erna in `redactie/` (13 december 2026, #2096).
  De stand staat niet meer achter de minuut, en onder de kop staat altijd de uitleg van het woord.
  De uitklapper op de kaart van een seizoen begint elke zege met de wedstrijd.
- **Later:** zie _De rijen van Matchwinnaars van een seizoen klappen open_ (23 december 2026, #2485): de kaart van een seizoen heeft geen blok meer, haar rijen klappen open.
- **Later:** zie _Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin_ (25 december 2026, #2611).
