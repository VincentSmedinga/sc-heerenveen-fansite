# Op Spelers linkt alleen de selectie, en een doelpuntenmaker is één rij

- **Datum:** 11 november 2026
- **Besluit:** op `/spelers` en `/spelers/<seizoen>` linkt alleen de kaart Selectie naar de pagina van een speler, en de kaart "Sinds 1990/91" (eerder "Alle tijden"), omdat zijn spelers meestal niet in de selectie van dat seizoen staan (#1101).
  De andere kaarten tonen de naam zonder link.
  `PlayersPage` haalt daarvoor `personSlug` uit de doelpunten en de cijfers van de rapporten voordat die de kaarten bereiken.
  - **Eén rij per persoon:** een doelpunt van ons zonder persoon, maar met een rij van de selectie die er wel een heeft, telt voor die persoon.
    `withGoals` in `packages/db/src/queries.ts` neemt dan `players.person_id` over, ook voor de naam en het adres van de pagina.
    Zo wordt een speler met een rij in meer seizoenen niet meer één rij per seizoen, en heeft hij zijn link.
  - **De gegevens blijven zoals ze zijn:** de doelpunten zelf houden hun lege `person_id` (zie #918).
- **Waarom:** op acceptatie hadden 1019 van de 2074 doelpunten van ons alleen een rij van de selectie, zodat dezelfde speler soms meer rijen kreeg, zonder link.
- **Alternatieven:** de doelpunten in de database herstellen (een zaak van de importer, een eigen issue); de links van alle kaarten houden (druk, en de selectie noemt al alle spelers).
- **Later:** zie _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_ (14 november 2026): `/spelers` heeft alleen de kaart Selectie, en op `/spelers/cijfers` is de naam van een speler een link als hij een pagina heeft.
  De kaart "Sinds 1990/91" staat op geen van beide pagina's, tot #1219 hem terugzet.
  Zie _Spelers · Cijfers telt ook alle seizoenen, met de topscorers sinds 1990/91_ (14 november 2026): de kaart is terug als "Topscorers sinds 1990/91" op `/spelers/cijfers/alle`.
