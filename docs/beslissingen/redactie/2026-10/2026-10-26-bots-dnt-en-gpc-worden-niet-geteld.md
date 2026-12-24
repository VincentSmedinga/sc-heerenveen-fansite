# Bots, DNT en GPC worden niet geteld

- **Datum:** 26 oktober 2026
- **Besluit:** bekende bots, onze importer en de controles van de hosting tellen niet mee, en een verzoek met `DNT: 1` of `Sec-GPC: 1` ook niet.
- **Waarom:** de cijfers moeten bezoekers zijn, geen crawlers.
  Wie zegt niet gevolgd te willen worden, wordt niet geteld, ook al volgen we niemand.
  Dat past bij onze belofte.
- **Alternatieven:** alles tellen (opgeblazen cijfers); alleen bots uitsluiten (DNT en GPC kosten weinig en zeggen iets over ons).
- **Hoe:** de lijst met patronen voor de browsertekst staat op één plek, `notVisitors` in `apps/site/src/visits.ts`.
  Een verzoek zonder browsertekst telt ook niet.
  Een bot die zich als browser voordoet, telt wel mee; de lijst groeit als er een opduikt.
- **Later:** de dagelijkse Lighthouse-controle doet zich voor als een gewone browser, want Lighthouse 13 zet geen "Lighthouse" meer in de browsertekst.
  Ze blijft buiten de cijfers met `DNT: 1`, dat de controle meestuurt (zie _We meten zelf, elke dag, met een vast budget voor wat kan en een melding voor tijd_ in `werkwijze/`, 7 november 2026).
- **Later:** zie _We tellen ook wat we niet meetellen, per reden_ (23 november 2026): een verzoek dat om deze redenen wegvalt, telt nu als een getal per dag en reden, en `directadmin` staat in `notVisitors`.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): er is niets meer om bots, Do Not Track en Global Privacy Control van uit te sluiten.
- **Later:** sinds GoatCounter telt, gelden Do Not Track en Global Privacy Control weer: zie _De site telt met GoatCounter, via een eigen baken_ (22 december 2026).
  De lijst `notVisitors` komt niet terug: alleen een browser die JavaScript draait, stuurt een weergave.
