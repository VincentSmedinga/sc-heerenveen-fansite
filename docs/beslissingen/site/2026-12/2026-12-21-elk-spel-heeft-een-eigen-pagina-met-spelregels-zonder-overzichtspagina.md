# Elk spel heeft een eigen pagina met spelregels, zonder overzichtspagina

- **Datum:** 21 december 2026
- **Besluit:** de spelregels staan op vier pagina's: `/fans/prognose/spelregels`, `/fans/uitblinker/spelregels`, `/fans/fjouwer/spelregels` en `/fans/tribune/spelregels` (wat mag in Van de tribune).
  Er is geen overzichtspagina en de Fantest heeft geen spelregels.
  Elke pagina heeft een link terug naar het spel, een kop met de naam van het spel, een intro, de uitleg in de brede kolom en de punten, de voorbeelden en de stand in kaarten in de zijkolom (`RulesPage`).
  De pagina's van Uitblinker en Van de tribune hebben geen punten of voorbeelden en dus één kolom.
  De pagina's hebben geen ankers en geen balk "Op deze pagina".
- **Besluit:** `/fans/spelregels` stuurt blijvend (308) door naar `/fans/prognose/spelregels`, in `next.config.ts`.
  Een oud adres met `#uitblinker`, `#fjouwer` of `#tribune` komt daardoor op de pagina van Prognose: de browser houdt het anker vast, maar de server kan er niet op sturen.
  Alle verwijzingen binnen de site gaan direct naar de nieuwe pagina's (`predictionRulesPath`, `ratingRulesPath`, `fjouwerRulesPath` en `storyRulesPath` in `fans-paths.ts`).
- **Besluit:** de kaart Account van de oude pagina is geen spelregel.
  Hij is een korte kaart "Je account" geworden in de zijkolom van Account maken, onder het formulier op een telefoon.
- **Waarom:** een supporter die bij een spel de regels opent, wil die van dat spel en niet die van alle spellen.
  Een kaart per spel op één pagina maakt die pagina lang, en een overzichtspagina is er één stap tussen.
- **Alternatieven:** de regels op de spelpagina zelf, wat die pagina's lang maakt; een overzichtspagina met links naar de vier.
- **Keuze bij het bouwen:** de link terug op de pagina van Van de tribune gaat naar Fans, tot de pagina van Van de tribune zelf er is.
- **Later:** de pagina van Van de tribune is er sinds 21 december 2026 (#2275), en de link terug gaat nu naar die pagina.
- **Later:** sinds 21 december 2026 zegt elke link terug in Fans alleen de naam van de pagina waarheen hij gaat; zie _Elke pagina van Fans heeft één soort link terug, of weet waarom niet_.
- **Later:** zie _Account maken heeft twee zachte kaarten in de zijkolom_ (21 december 2026, #2276): de kaart "Je account" is vervangen door "Wat we bewaren" en "Heb je al een account?".
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
