# Elke geplande wedstrijd heeft een pagina op het gewone adres, de Voorbeschouwing

- **Datum:** 16 november 2026
- **Besluit:** elke wedstrijd met de status `scheduled` en een club heeft een pagina op `/wedstrijden/<seizoen>/<datum>-<club>`, ook zonder verslag (#1316).
  Een wedstrijd met een andere status houdt de regels van _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_.
  Een geplande wedstrijd zonder club heeft geen pagina.
  - **Tot de aftrap** is de pagina de Voorbeschouwing (`phaseOf` is `upcoming`): `noindex`, niet in de sitemap, en een beschrijving die niets over een uitslag zegt.
    Programma en de kaart Wedstrijden op de homepage linken ernaar met "Voorbeschouwing", als laatste regel van de wedstrijd.
    Vanaf de aftrap is het adres de pagina van de live wedstrijd en later het verslag, en de delen van de Voorbeschouwing zijn weg.
    Een wedstrijd zonder verslag heeft vanaf de aftrap geen pagina meer, want er is dan niets live te tonen.
    **Later:** zie _De Voorbeschouwing blijft op de pagina tot er uitslaggegevens zijn_ (16 november 2026).
    Dit geldt niet meer.
  - **Een verslag wint:** een geplande wedstrijd die al een verslag heeft, toont altijd het verslag, ook vóór de aftrap (de opstelling), en de lijsten linken er met "Het verslag" naar.
    De Voorbeschouwing is de pagina van een wedstrijd zonder verslag.
  - **De kop** is `MatchHeader` met fase `upcoming` op de sterke kaart.
    De pil zegt "Voorbeschouwing" (de eigenschap `pill`), de clubs hebben streepjes in plaats van een uitslag, en een verborgen regel zegt "Nog niet gespeeld: <clubs>".
    De feiten zijn de competitie, de ronde, de dag met de aftrap ("Zaterdag 21 november, 20.00 uur", of "aftrap volgt") en het stadion; een onbekend stadion valt weg.
  - **De kaart Nieuws** staat in de brede kolom en toont hoogstens drie koppen die aan de club zijn gekoppeld (`getClubNews`), met "Meer nieuws over <club>" naar het zoeken in het nieuws op de naam van de club.
    Zonder koppen valt de kaart weg.
    De Bron (`WikipediaCredit` met het archief aan) staat in de smalle kolom.
    De kaarten van #1317, #1318 en #1319 komen elk als een eigen cel van de pagina bij.
- **Waarom:** een supporter wil vooraf weten wat hij kan verwachten, en het adres blijft hetzelfde als de wedstrijd begint en later het verslag krijgt.
  Na de aftrap zijn de delen van vóór de wedstrijd niet meer wat de lezer zoekt.
  Een bestaand verslag heeft meer te bieden dan een voorbeschouwing, en de pagina met de opstelling bestond al.
- **Nadeel:** het nieuws zoekt op de naam van de club, en het zoeken in het nieuws kan nog niet filteren op een club (de koppeling `item_clubs`).
- **Alternatieven:** een apart adres voor de voorbeschouwing, dat bij de aftrap doorstuurt; de delen laten staan onder het verslag; de Voorbeschouwing ook voor een wedstrijd met een verslag van vóór de aftrap (dan verdwijnt de opstelling).
- **Later:** vervangt _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_ (7 november 2026) waar die zegt dat een wedstrijd zonder verslag geen pagina heeft.
- **Later:** zie _De Voorbeschouwing blijft op de pagina tot er uitslaggegevens zijn_ (16 november 2026): de pagina verdwijnt niet bij de aftrap, en de delen van de Voorbeschouwing blijven staan.
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".
- **Later:** zie _De kaarten in de smalle kolom van een wedstrijdpagina staan in één sectie_ (26 november 2026): de bronvermelding staat vanaf 52 rem in de brede kolom, onder Nieuws.
  De kaarten van de smalle kolom krijgen niet elk een eigen cel, maar staan samen in één `Page.Section`.
- **Later:** zie _De kop van de Voorbeschouwing schrijft de datum en de tijd als de kop van het verslag_ (16 december 2026, #2169): de kop zegt "za 21 nov 20:00", en zonder aftraptijd niet meer "aftrap volgt".
  De andere feiten blijven.
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.
- **Later:** zie _De kop van een wedstrijd is altijd zacht, ook in de brede kolom_ (25 december 2026, #2597): de kop staat niet meer op de sterke kaart.
- **Later:** zie _Elke gespeelde wedstrijd zonder verslag heeft een kleine pagina_ (`site/`, 27 december 2026, #2744): een gespeelde wedstrijd zonder verslag heeft een pagina.
