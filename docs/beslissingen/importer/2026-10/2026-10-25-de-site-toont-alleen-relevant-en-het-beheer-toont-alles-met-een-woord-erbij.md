# De site toont alleen `relevant`, en het beheer toont alles met een woord erbij

- **Datum:** 25 oktober 2026
- **Besluit:** elke query die berichten voor bezoekers toont, gaat door één functie, `isShown` in `packages/db/src/queries.ts`: `relevance = 'relevant'` en `hidden_at IS NULL`.
  Dat zijn de koppen van de homepage, de afleveringen en hun aantal, en de podcasts in het filter.
  `/beheer/berichten` blijft alles tonen, van elke waarde, zodat een moderator ook een twijfelgeval vindt, en zet bij een bericht "twijfelgeval, niet op de site" of "niet over de club, niet op de site".
  Tests: de queries, de koppen en afleveringen in de site, en de controle in de browser (`e2e/relevance.spec.ts`) dat de twijfelgevallen op geen enkele pagina staan.
  De sitemap en de RSS-feed van Updates tonen geen berichten.
- **Waarom:** één plek voor de voorwaarde voorkomt dat een nieuwe query er een vergeet.
  De moderator moet een bericht kunnen vinden dat het filter ten onrechte weghoudt.
- **Alternatieven:** de voorwaarde in elke query zelf (zoals bij `hidden_at` tot nu toe); een apart scherm voor twijfelgevallen (een eigen issue).
- **Later:** zie _De lijst in het beheer heeft een schakelaar voor wel en niet op de site_ (2 november 2026): het beheer toont nog steeds alles, maar verdeeld over de groepen "Op de site" en "Niet op de site", en een twijfelgeval staat onder de tweede.
- **Later:** zie _Van een bericht met meerdere versies toont de site alleen de laatste kop_ (1 november 2026): `isShown` kijkt bij een bericht met een `thread_key` naar het hele verhaal.
  Een bericht zonder sleutel gaat door dezelfde voorwaarde als hier.
- **Later:** zie _Een redacteur kan een twijfelgeval of een bericht dat het filter weghoudt op de site zetten_ (9 november 2026): de voorwaarde is nu `hidden_at IS NULL` en (`relevance = 'relevant'` of `approved_at IS NOT NULL`).
  De importer raakt `approved_at` en `approved_by` nooit aan.
- **Later:** zie _Berichten toont een verhaal op één regel, en een verhaal is wat de site één keer toont_ in `site/` (16 december 2026): het beheer toont nog steeds alles, maar een verhaal op één regel.
