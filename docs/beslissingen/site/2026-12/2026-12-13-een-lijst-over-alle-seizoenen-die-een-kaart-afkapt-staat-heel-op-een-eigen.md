# Een lijst over alle seizoenen die een kaart afkapt, staat heel op een eigen pagina

- **Datum:** 13 december 2026
- **Besluit:** zes lijsten over alle seizoenen die een kaart op een themapagina afkapt, krijgen elk een eigen pagina met de hele lijst (#2055), te beginnen met de doelpuntenmakers (#2056).
  - Alleen een afgekapte lijst over alle seizoenen krijgt zo'n pagina.
  - De kaart houdt haar kop, anker, afbeelding om te delen en korte top, en krijgt onder aan een link naar de hele lijst, met het aantal erin.
    Die link staat er alleen als de kaart niet alles toont.
  - Het adres is dat van de themapagina van alle seizoenen met één Nederlands woord erachter, zoals `/spelers/doelpunten/alle/doelpuntenmakers`.
  - Boven de kop staat een link terug naar de kaart van die lijst, met de keuze van competitie.
  - De pagina heeft de keuze van competitie, en geen keuze van seizoen en geen kerncijfers.
  - De hele lijst staat in één tabel, in één kaart zonder kop, die zo breed is als de brede kolom van een themapagina.
  - Gelijke aantallen krijgen elk een eigen regel, en de plaats staat er één keer.
  - De eerste pagina bouwt ook wat de zes delen (`src/ListPage.tsx`).
- **Waarom:** de themapagina blijft kort en de hele lijst heeft een eigen adres.
  Een lijst van 241 doelpuntenmakers was verder dan de 25 nergens te zien.
  Een pagina is op een telefoon niet breder dan een kaart, dus voor verborgen kolommen lost ze niets op.
  Een tabel met weinig kolommen wordt over de hele breedte moeilijk te volgen, en in één tabel is de lijst te doorzoeken met één kop.
  `ShowAll` wees een link af die dezelfde pagina opnieuw laadt, en dit is een andere pagina met een eigen kop.
- **Alternatieven:** een pagina voor elke kaart die iets verbergt, ook per seizoen; alles in de kaart tonen; een aparte kaart met alleen een link, zoals bij de Eredivisie; een eigen onderdeel in het menu; alleen de balk onder het menu als weg terug; de pagina over de hele breedte; een tabel tot ongeveer plaats 60 met daaronder alleen namen per aantal; de namen van een gedeelde plaats samen in één regel; de knop houden en hem alle doelpuntenmakers laten tonen; eerst een issue met alleen het sjabloon.
- **Keuzes bij het bouwen** (13 december 2026):
  - De link onder aan de kaart staat niet in de afbeelding om te delen, zoals de knop die hij vervangt.
  - Een competitie zonder één wedstrijd telt alle wedstrijden, zoals op de themapagina.
    De zin "We hebben nog geen doelpuntenmakers." staat er dus alleen als er wedstrijden in de competitie zijn en niemand daarin scoorde.
  - Zonder iets te kiezen heeft de pagina geen lege ruimte voor de keuze.
  - Bij één speler zegt de regel onder de kop "Met de jaren bij de club.", niet "Met hun jaren".
- **Later:** zie _De pagina Hattricks toont elke hattrick, en de kaart linkt er altijd heen_ (13 december 2026, #2059): bij Hattricks staat de link er altijd als de kaart er is, ook als de top 5 alle spelers heeft.
- **Later:** zie _De pagina Matchwinnaars toont elke speler met zijn zeges, en de kaart linkt er altijd heen_ (13 december 2026, #2060): ook bij Matchwinnaars staat de link er altijd als de kaart een speler toont.
- **Later:** zie _De pagina met alle scheidsrechters toont de jaren, in de bredere hoofdkolom_ (13 december 2026, #2075): de kaart van een lijstpagina is niet altijd zo breed als de brede kolom van een themapagina.
  Een pagina met meer kolommen kan de bredere hoofdkolom kiezen.
- **Later:** zie _Een lijstpagina heeft het adres van haar thema met één Nederlands woord, ook als ze alle seizoenen telt_ (13 december 2026, #2076): het adres van een lijstpagina is dat van haar thema met één Nederlands woord erachter, zonder "alle".
  De rest van dit besluit blijft.
- **Later:** zie _De kaart Doelpuntenmakers tegen een club houdt haar top 5 en linkt naar een pagina met alle spelers_ (17 december 2026, #727): de kaart van een club die haar lijst afkapt, heeft er ook een eigen pagina, per club en niet over alle seizoenen van een themapagina.
- **Later:** zie _Strafschoppennemers, doelpunten per land en meeste seizoenen hebben een pagina met de hele lijst_ (26 december 2026, #2646).
- **Later:** zie _Meerdere doelpunten en Strafschopnemers zijn twee kaarten_ (27 december 2026, `2026-12-27-meerdere-doelpunten-en-strafschopnemers-zijn-twee-kaarten.md`).
