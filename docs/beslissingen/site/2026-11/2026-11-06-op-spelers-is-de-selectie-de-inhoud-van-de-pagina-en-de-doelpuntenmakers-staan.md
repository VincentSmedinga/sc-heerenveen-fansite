# Op Spelers is de selectie de inhoud van de pagina, en de doelpuntenmakers staan in de zijkolom

- **Datum:** 6 november 2026
- **Besluit:** de kaart Selectie is de hoofdkaart van Spelers, op het witte vlak, met de zin over de volledigheid van het seizoen (#765, dat #747 overneemt).
  De kaart Doelpuntenmakers gaat naar de zijkolom, op het zachte vlak, met Bijzondere doelpunten en de bronvermelding.
  De schakelaar voor de competitie gaat mee naar de zijkolom.
  De selectie toont het rugnummer en de naam, zonder link, en ook spelers die de selectie verlieten.
  **Later:** sinds #1087 (11 november 2026) is de naam van een speler met een pagina een link (zie _De naam van een speler van ons linkt naar zijn pagina_).
  - **De kaart:** `SeasonSquadCard` in `src/SeasonSquadCard.tsx` heeft een kop van niveau 2 met het anker `#selectie`, de zin, en een kop van niveau 3 en een lijst per positie: Doelmannen, Verdedigers, Middenvelders en Aanvallers.
    Een positie zonder spelers blijft weg.
    Een speler zonder positie, tussen spelers mét positie, staat in een laatste deel "Positie onbekend".
    Heeft geen enkele speler van het seizoen een positie (de tabellen tot en met 2005/06), dan is er één lijst zonder kopjes.
    De regel is `ShortPlayer` van het designsysteem: het rugnummer en de naam, met de klassen van `ShortMatch`.
    **Later:** sinds 7 november 2026 is de regel een `PlayerName` met `shirtNumber` in een `ShortFact`; `ShortPlayer` bestaat niet meer (zie _Het rugnummer en een regel achter de naam zijn opties van PlayerName, en ShortPlayer vervalt_ in `designsysteem/`).
  - **De volgorde:** op rugnummer, spelers zonder rugnummer achteraan, dan op de zoekterm (de achternaam, dus `van Aken` staat onder de V) en de naam.
    De volgorde komt uit de query `listSeasonPlayers` in `packages/db`; die geeft, anders dan `listSquad`, ook spelers die de selectie verlieten.
    **Later:** zie _Een speler die niet heeft meegedaan, staat voor bezoekers niet bij dat seizoen_ (23 december 2026): wie de selectie verliet zonder mee te doen, geeft de query niet meer.
  - **De zin:** uit `squad_completeness` (de teksten van #747) onder de kop, zonder percentage.
    Bij `onbekend` en bij een seizoen zonder rij staat alleen de kop en de zin, ook als er spelers zijn opgeslagen.
    Een seizoen met alleen `statistieken` zegt dat wie op de bank bleef waarschijnlijk ontbreekt.
  - **De bronvermelding:** `SourceCredit` noemt ook de pagina's van de selectie (`wikipedia_pages` met de soort `squad`), de Engelse met "(Engelse Wikipedia)", en Wikidata met de licentie CC0 als een speler daarvandaan komt.
  - **De volgorde in de bron:** de kaart Selectie staat vóór de zijkolom, dus op een telefoon komt de selectie eerst.
    Er is geen `order` in de CSS.
    De schakelaar staat bovenaan de zijkolom, boven de kaarten die hij verandert.
    **Later:** zie _Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom_ (6 november 2026): de schakelaar staat bovenaan de hoofdkolom.
- **Waarom:** de projecteigenaar vroeg om de selectie als hoofdkaart en de doelpuntenmakers in de zijkolom op blauw.
  De zin hoort bij de lijst waarover hij gaat.
  De schakelaar verandert alleen de kaarten met doelpunten.
  Een speler die vertrok, hoort bij het seizoen.
  Een naam zonder link vraagt geen verzoek en laat de bezoeker niet de site verlaten.
- **Alternatieven:** de schakelaar boven de selectie laten staan (hij lijkt dan de selectie te sturen).
  Alleen spelers die nu in de selectie staan (een seizoen mist dan wie in de winter vertrok).
  De naam als link naar Wikipedia (kan later).
  De zin onderaan de kaart (de bezoeker leest de lijst eerst zonder de kanttekening).
- **Later:** vult _Op Spelers is de ranglijst witte inhoud, en de bijzondere doelpunten staan in de zijkolom_ (1 november 2026) aan: de ranglijst is niet meer de inhoud van de pagina.
- **Later:** de kaart Selectie toont sinds 9 november 2026 ook een seizoen met alleen spelers uit de verslagen, als één lijst met namen en met een zin die de bron noemt; zie _De kaart Selectie toont de spelers uit de verslagen alleen als ze de beste bron zijn_ (#935).
