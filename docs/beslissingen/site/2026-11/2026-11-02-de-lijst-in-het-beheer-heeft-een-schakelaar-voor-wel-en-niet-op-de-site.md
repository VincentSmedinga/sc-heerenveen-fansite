# De lijst in het beheer heeft een schakelaar voor wel en niet op de site

- **Datum:** 2 november 2026
- **Besluit:** `/beheer/berichten` toont de nieuwste 50 berichten van één groep, met een schakelaar (`SegmentedLinks`, kleine maat, naam "Welke berichten") met "Op de site" en "Niet op de site".
  - **De groep:** "Op de site" is de standaard en heeft niets in het adres.
    "Niet op de site" is `?toon=niet-op-de-site`.
    Een andere waarde valt terug op de standaard.
  - **De regel:** `isOnSite` in `apps/site/src/beheer/items.ts` zegt dat een bericht op de site staat als het niet verborgen is, de import het `relevant` vond en de publicatietijd niet in de toekomst ligt.
    Alle andere berichten staan niet op de site: de verborgen, de twijfelgevallen, de berichten die niet over de club gaan en de berichten met een tijd die nog komt.
    `listItems` gebruikt alleen die functie, en haalt "niet op de site" uit hetzelfde zoekwerk met `not`, dus een bericht staat in precies één groep.
  - **Het vakje:** onder "Niet op de site" staat in het zoekformulier "Alleen door de redactie verborgen" (`?redactie=1`), dat alleen de berichten toont die een redacteur verborg.
    Onder "Op de site" is er geen vakje en telt `redactie` niet, want daar kan geen verborgen bericht staan.
    De schakelaar naar "Op de site" laat het vakje los, die naar "Niet op de site" houdt het vast als het aangevinkt was, en "Toon alle berichten" wist alleen de zoekopdracht.
    Het formulier is een GET-formulier zonder JavaScript met één knop "Zoeken", die de groep meestuurt (`name="toon"` en `value="niet-op-de-site"` op de knop, want het designsysteem heeft geen verborgen veld).
  - **Wie verborg het:** bij een verborgen bericht staat "Verborgen op {tijd} door {e-mailadres}. Reden: …", uit het account in `hidden_by`.
    Bestaat het account niet meer, dan staat er "een verwijderd account".
  - **Geen formulier waar het niets doet:** een bericht dat de import niet op de site zet en dat niemand verborg, krijgt geen formulier om te verbergen.
    De vermelding "twijfelgeval, niet op de site" of "niet over de club, niet op de site" blijft.
    Een bericht met een tijd die nog komt, houdt het formulier en krijgt de vermelding "nog niet gepubliceerd, niet op de site".
  - **Verbergen en tonen:** de acties krijgen de groep, het vakje en de zoekopdracht mee en eindigen op dezelfde groep.
    Het bericht staat daarna in de andere groep, en de melding "Verborgen" of "Weer getoond" zegt wat er gebeurde.
    De acties, de logregels en de rechten zijn niet veranderd.
- **Waarom:** een moderator die iets wil verbergen, scrolde langs berichten die er nooit op stonden, en wie iets weer wil tonen, zocht tussen alles.
  De lengte van 50 geldt per groep, zodat de twijfelgevallen de berichten die wel op de site staan niet wegdrukken.
- **Het verschil met de site:** `isShown` in `packages/db/src/queries.ts` (zie _De site toont alleen `relevant`, en het beheer toont alles met een woord erbij_) is geen losse voorwaarde.
  Hij kijkt ook of de bron aanstaat, laat bij een bericht met een `thread_key` alleen de laatste versie van het verhaal door en voegt een verhaal van twee bronnen van één uitgever samen.
  `isOnSite` doet dat niet, en kijkt per bericht.
  Een bericht dat de site samenvouwt met een nieuwer bericht van dezelfde krant (zelfde onderwerp), of dat van een bron staat die uit is, kan hier dus "op de site" staan terwijl de bezoeker het niet ziet.
  We nemen dat voor lief: de groep is er om een bericht te vinden dat een redacteur wil verbergen, en dat bericht staat er dan nog steeds.
- **Nadeel:** de groep "Op de site" kan een bericht tonen dat de bezoeker door de samenvouwregel of een bron die uitstaat niet ziet.
- **Alternatieven:** `isShown` hergebruiken (hij is geen losse voorwaarde: hij hoort bij de query van de homepage en heeft de bron en de andere versies van het verhaal nodig); een derde keuze "Alles" (de projecteigenaar koos twee groepen); een apart vakje voor de twijfelgevallen (een eigen issue als het nodig blijkt).
- **Later:** zie _Een redacteur kan een twijfelgeval of een bericht dat het filter weghoudt op de site zetten_ (9 november 2026): een bericht staat ook op de site als een moderator het goedkeurde (`approved_at`), en een goedgekeurd bericht zegt "door een moderator op de site gezet".
- **Later:** zie _Berichten toont een verhaal op één regel, en een verhaal is wat de site één keer toont_ (16 december 2026): een regel is een verhaal, dat op de site staat als een van zijn berichten dat doet.
  `isOnSite` staat nu in `apps/site/src/beheer/stories.ts`, en `listStories` neemt de plaats van `listItems` in.
  Het verschil met de site is kleiner: de regel van een verhaal op de site toont het bericht dat de site toont.
  Alleen een verhaal van een bron die uitstaat, staat er nog wel op de site terwijl de bezoeker het niet ziet.
