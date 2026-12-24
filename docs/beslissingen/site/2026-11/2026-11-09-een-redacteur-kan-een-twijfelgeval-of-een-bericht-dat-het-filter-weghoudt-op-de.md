# Een redacteur kan een twijfelgeval of een bericht dat het filter weghoudt op de site zetten

- **Datum:** 9 november 2026
- **Besluit:** `items` krijgt `approved_at` en `approved_by` (de moderator).
  Een bericht staat op de site als `hidden_at IS NULL` en (`relevance = 'relevant'` of `approved_at IS NOT NULL`).
  Verbergen wint van goedkeuren.
  De importer raakt `approved_at` en `approved_by` nooit aan, ook niet als het filter later anders oordeelt.
  `isShown` in `@fansite/db/queries` en `isOnSite` in `apps/site/src/beheer/items.ts` volgen die regel, en een goedgekeurd bericht telt ook mee bij een verhaal met meerdere versies.
- **Besluit:** elke moderator met een beheerrol (dezelfde rollen als bij verbergen) kan een twijfelgeval of een "niet over de club"-bericht goedkeuren, zonder reden, met de knop "Op de site zetten".
  Het logboek (`audit_log`) krijgt de acties `item.approve` en `item.unapprove`.
- **Besluit:** een goedgekeurd bericht kan weer van de site worden gehaald met "Terug naar het oordeel van het filter": `approved_at` en `approved_by` worden leeg, en het bericht is weer wat het filter zei.
  Een bericht dat de import `relevant` vond, is niets om goed te keuren: `approveItem` doet er niets mee (`unchanged`).
- **Waarom:** een eigen kolom overleeft elke import en laat in de database zien wie het deed.
  Zonder reden is het één klik, en het logboek bewaart wie en wanneer.
  De moderator hoeft geen gelijk te halen op het filter.
- **Alternatieven:** `relevance` zelf overschrijven (gaat tegen de import in, die het bij elke run opnieuw bepaalt); een reden verplichten zoals bij verbergen; de goedkeuring laten vervallen als het filter van mening verandert (een keuze van een mens verdwijnt dan ongemerkt).
- **Gevolg:** het beheer heeft geen scherm voor het logboek, dus de twee acties staan alleen in `audit_log`.
- **Later:** dezelfde knop staat ook op de pagina van een mail over twijfelgevallen; zie _Op de pagina van een mail beslis je, de link geeft geen recht_.
- **Later:** zie _Berichten toont een verhaal op één regel, en een verhaal is wat de site één keer toont_ (16 december 2026): de knoppen gelden nu voor alle berichten van een verhaal, en `isOnSite` staat in `apps/site/src/beheer/stories.ts`.
