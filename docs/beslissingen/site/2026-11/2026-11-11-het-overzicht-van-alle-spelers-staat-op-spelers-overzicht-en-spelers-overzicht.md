# Het overzicht van alle spelers staat op `/spelers/overzicht` en `/spelers/overzicht/land`, met `overzicht` als gereserveerd adres

- **Datum:** 11 november 2026
- **Besluit:** het overzicht van alle spelers staat op `/spelers/overzicht` (op naam) en `/spelers/overzicht/land` (op land), en `overzicht` is een gereserveerd adres voor spelers (#1138).
  - **Gereserveerd:** `reservedPlayerSlugs` in `packages/db/src/person-slugs.ts` heeft `kies` en `overzicht`, en `isPlayerSlug` leest die lijst, zodat geen persoon `overzicht` als slug krijgt.
    Een test controleert dat.
  - **Geen aparte vorm met een vraagteken:** elke weergave is een eigen pagina met een eigen adres, in de sitemap en niet `noindex`.
    De pagina leest de gegevens op elk verzoek (`force-dynamic`) en toont de foutpagina zonder database.
  - **Een link, geen menu-item:** `/spelers` heeft in de titelrij een link "Alle spelers"; het hoofdmenu wijst op beide pagina's Spelers aan.
    **Later:** vervangen door het item "Overzicht" in het submenu van Spelers (#1141), zie "Het submenu van Spelers heeft twee items".
- **Waarom:** de pagina van een speler en van een seizoen delen het ene dynamische deel `/spelers/<…>` (zie het commentaar in `app/spelers/[seizoen]/page.tsx`).
  Een vaste map wint, maar dan mag geen speler dat adres als naam hebben.
  Elke weergave heeft een eigen adres, zodat je er een kunt delen en het zonder JavaScript werkt.
- **Alternatieven:** `/spelers/alle` of `/spelers?weergave=land` (een vraagteken in het adres is geen eigen pagina en vergt een tweede pad); `/overzicht/spelers` (buiten het onderdeel Spelers).
- **Later:** zie _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_ (14 november 2026): `cijfers` is ook een gereserveerd adres.
