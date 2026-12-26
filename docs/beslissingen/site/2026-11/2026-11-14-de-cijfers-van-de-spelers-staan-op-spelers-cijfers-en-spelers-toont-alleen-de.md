# De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie

- **Datum:** 14 november 2026
- **Besluit:** de cijfers van de spelers hebben een eigen pagina, `/spelers/cijfers` voor het lopende seizoen en `/spelers/cijfers/<seizoen>` voor een eerder seizoen, met de seizoenskiezer op `/spelers/cijfers/kies` (#1218, onderdeel van #1207).
  `cijfers` is een gereserveerd adres onder `/spelers`: `reservedPlayerSlugs` heeft het, zodat geen persoon het als naam krijgt en `/spelers/cijfers` geen seizoen is.
  - **De opbouw:** de kop "Cijfers van de spelers", de werkbalk met de seizoenskiezer en de keuze van competitie, en dan een witte hoofdkolom en een zijkolom met zachte kaarten.
    De hoofdkolom heeft Doelpuntenmakers (alle spelers die scoorden, met de kolom W waar we de wedstrijden kennen) en, in een seizoen met opstellingen, de tabel Alle spelers.
    De zijkolom heeft Assists en Minuten (in een seizoen met opstellingen), Bijzondere doelpunten, en de bronvermelding als laatste.
    Op een telefoon volgt de zijkolom de hoofdkolom.
  - **De naam is een link:** op deze pagina linkt de naam van een speler naar zijn pagina als hij er een heeft.
    Dat vervangt de regel van _Op Spelers linkt alleen de selectie, en een doelpuntenmaker is één rij_ voor deze pagina.
  - **De ankers verhuizen mee, zonder omleiding:** `#doelpuntenmakers` (met `#topscorers`), `#bijzondere-doelpunten`, `#alle-spelers`, `#assists` en `#minuten` staan nu op `/spelers/cijfers`.
    Een link ernaar op `/spelers` breekt.
    Het anker `#sinds-1990-91` staat op geen van beide pagina's, tot #1219 de kaart terugzet.
  - **`/spelers` toont alleen de selectie:** de kaart Selectie en de bronvermelding, met alleen de seizoenskiezer in de werkbalk.
    `/spelers` leest `?competitie=` niet meer, en `/spelers/kies` neemt de keuze niet mee.
    De zijkolom heeft een sterke kaart "Cijfers van dit seizoen" met één zin en de link "Naar de cijfers van de spelers", naar hetzelfde seizoen.
    `/spelers` heeft één kaart en dus geen balk "Op deze pagina:", zoals het ontwerp laat zien; die van `/spelers/cijfers` linkt naar de kaarten die er staan.
  - **Het submenu:** Cijfers, Overzicht, Zoeken.
    Cijfers houdt het seizoen van de pagina vast en is op `/spelers/cijfers` en de seizoenen eronder de huidige pagina; het hoofditem Spelers houdt daar ook het seizoen van de pagina vast.
  - **Bezoeken:** `/spelers/cijfers/<seizoen>` telt als een bezoek aan `/spelers/cijfers`.
- **Waarom:** de cijfers van de spelers stonden in de zijkolom van de selectie en de pagina las als twee pagina's in één.
  Een eigen pagina geeft de cijfers de ruimte en de selectie rust, en past bij Wedstrijden, dat zijn cijfers ook op een eigen pagina krijgt (#1208).
- **Alternatieven:** de cijfers in de zijkolom houden en er kaarten bij zetten; een tab op `/spelers`; de kaart Sinds 1990/91 al op de nieuwe pagina houden (die komt terug bij alle seizoenen, #1219).
- **Later:** zie _De kaart toont alleen wat we kennen, en zegt hoeveel dat is_ (14 november 2026): de zijkolom van `/spelers` heeft ook de zachte kaart "De selectie in het kort".
- **Later:** zie _Spelers · Cijfers telt ook alle seizoenen, met de topscorers sinds 1990/91_ (14 november 2026): de kaart Sinds 1990/91 is terug op `/spelers/cijfers/alle`, met het anker `#topscorers-sinds-1990-91` in plaats van `#sinds-1990-91`.
- **Later:** zie _De pagina Spelers toont de top van het seizoen in vier kleine kaarten_ (16 november 2026): de sterke kaart "Cijfers van dit seizoen" is weg, en vier kleine kaarten staan ervoor in de plaats.
- **Later:** zie _Alles onder `/spelers/cijfers` vervalt, zonder omleiding_ (2 december 2026): `/spelers/cijfers` en alles eronder zijn "niet gevonden" (#1885, #1890).
  `cijfers` blijft een gereserveerd adres.
  De cijfers staan op Doelpunten, Speeltijd en Historie, en de balk van Spelers heeft vijf links in plaats van Cijfers, Overzicht en Zoeken.
- **Later:** zie _Elke pagina met vijf kaarten of meer heeft de balk "Op deze pagina:"_ (23 december 2026, #2489): `/spelers` heeft meer kaarten en dus de balk.
- **Later:** zie _Historie onder Spelers heet Selecties_ (26 december 2026): de themapagina Historie onder Spelers heet nu Selecties.
