# Berichten toont een verhaal op één regel, en een verhaal is wat de site één keer toont

- **Datum:** 16 december 2026
- **Besluit:** `/beheer/berichten` toont een regel per verhaal (#2145).
  Een verhaal is wat de site één keer toont: de berichten van de kranten van één uitgever met dezelfde sleutel (`publisher` en `thread_key`).
  Bij een bron zonder uitgever zijn het de berichten van die bron onder één sleutel, en een bericht zonder sleutel is zijn eigen verhaal.
  - **De database verandert niet:** de lijst groepeert in de query, in `apps/site/src/beheer/stories.ts`.
  - **De regel:** staat het verhaal op de site, dan zijn kop, link en tijd die van het bericht dat de site toont (`isShownHeadline` in `@fansite/db/queries`).
    Staat er onder de koppen van het nieuws geen, zoals bij een podcast (die staat op `/nieuws/podcasts`) of een bron die uitstaat, dan die van het nieuwste bericht op de site.
    Staat het niet op de site, dan die van het nieuwste bericht.
  - **Alle versies:** een uitklapblok (`Disclosure`) toont elke kop één keer, met wat het filter van de zichtbare kopieën vond.
    Een kop is pas "verborgen" als elke kopie ervan dat is.
  - **Een verhaal dat op zijn tijd wacht:** het heeft "Verberg" en geen "Op de site zetten", zoals een los bericht met een tijd die nog komt.
    Goedkeuren verandert daar niets aan.
    Staat er al een gepubliceerd twijfelgeval in het verhaal, dan is de knop er wel: goedkeuren zet het verhaal dan meteen op de site.
    Na een goedkeuring van een bericht dat nog op zijn tijd wacht, belooft de melding geen vijf minuten.
- **Waarom:** de lijst volgt dan de site, en elke actie werkt vanzelf op alle kopieën.
- **Nadeel:** de lijst vraagt eerst alle koppen van de site op en groepeert daarna alle berichten.
  Op de kopie van acceptatie van 15 december 2026 (34.629 nieuwsberichten) duurt de groep "Op de site" daardoor ongeveer een halve seconde, en dat groeit mee.
- **Alternatieven:** een tweede knop "Verberg het hele verhaal" naast "Verberg" (lost de klikken op, maar de lijst houdt veertien regels); ook berichten met dezelfde kop bij andere uitgevers samennemen (sinds 27 november kwam dat bij één kop voor); in JavaScript groeperen (elke weergave leest dan alle berichten in); het verhaal in de database bewaren (een migratie, en de importer moet het bijhouden).
