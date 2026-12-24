# De testinvoer van Fans gaat weg met één opdracht die eerst telt, alleen op acceptatie

- **Datum:** 22 december 2026
- **Besluit:** één opdracht, `packages/db/clear-fans.mjs`, verwijdert wat fans op acceptatie invulden (#2349).
  Ze staat in `packages/db/src` (`clear-fans-input.ts` met de logica, `clear-fans-command.ts` als startpunt), en `assemble` bundelt haar tot één bestand, zoals de back-upopdracht.
  - **Proefrun:** zonder vlag telt ze per tabel hoeveel rijen er zouden gaan, schrijft dat op en wijzigt niets.
  - **Echte run:** met `--remove` verwijdert ze alles in één transactie en schrijft per tabel hoeveel rijen er gingen.
    Gaat iets mis, dan blijft alles zoals het was.
  - **Alleen acceptatie:** ze stopt, in beide vormen, tenzij `SITE_ENV` `acceptance` is, voordat ze de database opent.
  - **Wat weg gaat:** `predictions`, `fantasy_picks`, `fantasy_player_lines`, `player_ratings`, `coach_ratings`, `quiz_entries`, `supporter_stories` en `supporter_reminders`; de rijen met bron `fans` van `match_player_ratings` en `match_coach_ratings`; de deelnemers en het gemiddelde van de quizzen van de redactie; en de regels van `audit_log` over verhalen en fans.
  - **Wat blijft:** de accounts van fans met hun instellingen en blokkades, hun sessies en inloglinks, de accounts van de redactie, alle quizzen en vragen, de rijen met bron `oude-fansite` en alles wat is geïmporteerd.
  - **De workflow:** `clear-fans.yml` start haar met de hand voor de omgeving acceptatie.
    Met `remove` op `nee` (de standaard) draait de proefrun; met `ja` maakt hij eerst een back-up en draait dan de opdracht met `--remove`.
    De aantallen komen in de samenvatting van de run.
  - **Een nieuwe tabel van een spel:** een test vergelijkt elke tabel met een kolom `supporter_id` met de lijst van deze opdracht en de lijst van wat blijft, en faalt als er een tabel in geen van beide staat.
  - **Geen migratie:** het is een opdracht, geen stap van de deploy of de import.
- **Waarom:** de volgende release noemt Fans openbaar, en niets van de invoer van testaccounts mag in de standen, gemiddelden of cijfers van het seizoen terechtkomen.
  Een proefrun en een back-up laten de projecteigenaar eerst kijken en zo nodig terugzetten.
  De opdracht staat in `packages/db`, naast de back-up, omdat ze alleen de database nodig heeft: de site en de importer laadt ze niet, en het ene bestand van `assemble` draait zonder `node_modules` op de host.
- **Alternatieven:** SQL één keer met de hand op de host (geen proefrun, geen test, geen bewaking tegen productie); de opdracht zelf op de host draaien zonder workflow (geen back-up vooraf, geen log); de opdracht in de importer zetten (die draait elk kwartier, dus een verkeerde vlag raakt de data van het spel); de opdracht na gebruik weghalen (een gat als er vóór de lancering nog een opruiming nodig is); de regels van het beheerlogboek bewaren (ze wijzen dan naar verhalen die er niet meer zijn).
- **Later:** dit is de enige code die regels van `audit_log` verwijdert; zie de **Later:**-regel bij _Het logboek van het beheer krijgt één schrijffunctie, en alleen toevoegen_ in `site/`.
