# Een speler van ons mist soms in `players`, een speler van de tegenstander is alleen een naam

- **Datum:** 7 november 2026
- **Besluit:** `match_appearances.player_id` verwijst naar `players` van het seizoen van de wedstrijd (#828).
  `playerSources` krijgt de waarde `verslag`, achteraan de lijst, voor een speler die het beheer toevoegt omdat de selectie van Wikipedia hem nog niet heeft.
  Een speler van de tegenstander krijgt geen rij in `players` of `persons`.
  - **De migratie** zet `verslag` ook in de lijst van `squad_completeness.best_source`, want die kolom gebruikt dezelfde lijst.
    De importer kiest als beste bron de eerste uit de lijst die spelers heeft, dus `verslag` wint nooit van een echte lijst.
    Het plafond van `verslag` in `sourceCeilings` (de kans dat een lijst de hele selectie is) is 30, zoals dat van `doelpunten`: een speler uit een verslag zegt niets over de rest van de selectie.
- **Waarom:** de selectie van Wikipedia loopt achter (zie de volledigheid van de selectie, #745), en een verslag mag daar niet op wachten.
  De tegenstander heeft elk seizoen dezelfde spelers niet, en we tonen geen pagina's of cijfers van hen.
- **Later:** vult de beslissing _Een rij in `players` blijft een speler in een seizoen, met een bron en soms zonder positie_ aan: `playerSources` heeft nu `verslag` als laatste bron.
- **Later:** sinds 10 november 2026 staat `redactie` achter `verslag` in `playerSources`; zie _Een persoon van de redactie mag zonder Wikipedia-pagina, en `redactie` is de laatste bron van een speler_.
- **Later:** `verslag` wint nog steeds nooit van een echte lijst, maar is sinds 9 november 2026 wel de beste bron van een seizoen zonder andere lijst: de import van de oude site bewaart dan een rij in `squad_completeness`, en de kaart Selectie toont die spelers met de zin dat ze uit de verslagen komen (#935); zie _De importer bewaart ook de volledigheid van een seizoen met alleen spelers uit verslagen_ in `importer/`.
- **Later:** sinds 22 november 2026 kan de rij van een speler van de tegenstander een persoon hebben (`match_appearances.person_id`, #1544): hij krijgt nog steeds geen rij in `players`, maar wel een rij in `persons` als zijn naam bij precies één persoon past; zie _Een regel van de tegenstander in een verslag kan een persoon hebben_.
