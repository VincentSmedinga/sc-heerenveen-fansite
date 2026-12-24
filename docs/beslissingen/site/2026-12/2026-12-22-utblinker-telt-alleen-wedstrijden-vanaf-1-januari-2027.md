# Útblinker telt alleen wedstrijden vanaf 1 januari 2027

- **Datum:** 22 december 2026
- **Besluit:** Útblinker telt alleen wedstrijden vanaf 1 januari 2027 (#2340).
  De datum is één vaste waarde, `ratingStartDate`, in `packages/db/src/rating-start.ts`; de regel van het venster in `rating-window.ts` gebruikt hem.
  Er komt geen instelling in Beheer en geen datum per seizoen.
  - **Het venster:** `findRatingWindow` kijkt alleen naar wedstrijden vanaf die dag, en `ratingWindowOf` geeft voor een eerdere wedstrijd de staat `none`.
    Tot de eerste wedstrijd van 2027 is gespeeld is er dus niets open, ook de wedstrijd tegen FC Utrecht niet; `next` is dan de eerste wedstrijd vanaf de begindatum, en `beforeStart` staat aan.
  - **De server:** `saveRatings` weigert een wedstrijd van vóór de begindatum, ook met een oud formulier, en de schrijfopdracht controleert de datum zelf nog eens.
    De stap die het venster sluit (`closeRatingWindows`) laat zulke wedstrijden liggen.
  - **De bekerwedstrijd** tegen N.E.C. op 13 januari telt mee, net als elke andere wedstrijd vanaf de begindatum.
  - **De teksten:** de kaart op Fans zegt "Nog niet open" met de eerste wedstrijd van 2027 uit de gegevens, de pagina Útblinker toont dan alleen de kaart "Volgende wedstrijd" zonder formulier, de spelregels en de pagina Útblinker van het jaar noemen de start.
    De herinnering per e-mail hoort bij Foarsizzing en noemt geen cijfers; een test legt dat vast.
  - **De gegevens:** de pagina's filteren niet op de begindatum.
    De cijfers van vóór 2027 op acceptatie (van testaccounts) verwijdert de Operator na de deploy, met een eigen opdracht en niet in een migratie; zo hoeft geen vraag in de code te weten van gegevens die alleen daar staan.
  - **De tests:** de datum staat in een bestand van zichzelf (`rating-start.ts`), zodat de configuratie van Vitest in de pakketten `db`, `site` en `importer` er voor de andere tests een eerdere dag voor in de plaats zet (`rating-start.testing.ts`); de tests van de begindatum zetten de echte datum terug.
  - **De browsertests:** hun server zet `E2E_RATING_START_DATE` (alleen in `apps/site/playwright.config.ts`), omdat hun wedstrijd minuten geleden is gespeeld op de echte klok.
    Een waarde die niet op een datum lijkt, valt terug op de vaste datum.
- **Waarom:** de competitie is bij de winterstop precies halverwege.
  De cijfers van het seizoen dekken zo de tweede helft, met elke tegenstander één keer, en blijven eerlijk te vergelijken.
- **Alternatieven:** een instelling in Beheer of een datum per seizoen (meer dan nu nodig is); de oude cijfers bewaren maar niet tellen (filters op veel plekken voor gegevens die alleen op acceptatie bestaan).
