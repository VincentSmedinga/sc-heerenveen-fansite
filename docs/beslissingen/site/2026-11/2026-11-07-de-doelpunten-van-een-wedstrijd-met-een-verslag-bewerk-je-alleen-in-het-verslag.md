# De doelpunten van een wedstrijd met een verslag bewerk je alleen in het verslag

- **Datum:** 7 november 2026
- **Besluit:** heeft een wedstrijd een verslag (in elke status), dan toont het formulier van de wedstrijd de doelpunten als tekst, zonder velden, met een link naar het verslag (#829).
  Het verslag schrijft de doelpunten naar `match_goals` en zet de markering `goals_edited`, met de vaste reden "Verslag van de wedstrijd".
  Er is geen veld voor een reden: een verslag in meerdere keren invullen kost dan bij elke keer een zin.
  - **Het formulier van de wedstrijd** laat de doelpunten dan zoals het verslag ze maakte, en slaat de aftrap en de uitslag op zoals altijd.
    Een wedstrijd met een verslag blijft gespeeld: de status veranderen kan pas als het verslag weg is.
  - **"Invoer weghalen"** zet de aftrap en de uitslag terug en laat de doelpunten en hun markering staan.
    Die haalt alleen "Verslag weghalen" weg.
  - **Wikipedia neemt de doelpunten over** (de afwijking die een beheerder beslist, of de import na zeven dagen): de doelpunten verliezen dan de speler van het verslag.
    Het verslag blijft, en de lijst zegt Controleer als het `klaar` was en niet meer klopt.
- **Waarom:** twee plekken om dezelfde doelpunten te bewerken maken verschillen die niemand ziet.
  De markering houdt de import van Wikipedia van de doelpunten af.
- **Alternatieven:** een reden bij elke keer opslaan (zoals de rest van het beheer), wat bij tientallen keren per seizoen vervelend is voor wat een gewone invoer is.
- **Later:** vult _De invoer van de redactie staat in de gewone tabellen, met een markering_ in `importer/` aan: ook een verslag zet `goals_edited`, en de import houdt de spelers (`appearance_id`) van de doelpunten vast zolang de markering staat.
- **Later:** zie _Een wedstrijd die nog wordt gespeeld heeft een pagina met "Live" en een knop voor het einde_ (8 november 2026): een wedstrijd met een verslag is gespeeld, of wordt nog gespeeld (`scheduled`) en blijft dat tot de knop "Wedstrijd afgelopen" of de import hem een uitslag geeft; andere statussen kan het formulier nog niet zetten zolang het verslag er is.
- **Later:** zie _De doelpunten van een wedstrijd met een verslag zijn van het verslag_ in `importer/` (11 november 2026): Wikipedia neemt de doelpunten van een wedstrijd met een verslag nooit meer over, niet door een beheerder en niet na zeven dagen.
  De startpagina van het beheer telt de verslagen die niet meer kloppen.
- **Later:** de vaste reden is "Wedstrijdgegevens", en sinds 30 december 2026 ook in oude regels (#2940).
