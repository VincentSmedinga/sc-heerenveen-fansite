# De tabellen van de stadions zijn `stadiums`, `stadium_names` en `club_home_grounds`

- **Datum:** 16 november 2026
- **Besluit:** `stadiums` is het veld, met het Wikidata-nummer (uniek, mag leeg zijn), de plaats, de coördinaten, de straat, de postcode en de markering `place_source` (`manual` of `wikidata`) voor plaats en coördinaten.
  `stadium_names` heeft de namen van een stadion in volgorde, met een start als seizoen of als dag, zoals `club_stadiums`: nooit allebei, en alleen de eerste rij mag zonder start.
  `club_home_grounds` heeft per club de velden waarop hij thuis speelde, in volgorde, met dezelfde start.
  `matches.stadium_id` verwijst naar het stadion van een wedstrijd, en `matches.stadium` blijft de tekst van de bron.
  De migratie is `0081_add_stadiums`; ze maakt de tabellen leeg en zet de kolom leeg, en kan opnieuw draaien.
  De dump van `pnpm db:backup` neemt de drie tabellen mee met hun rijen, want het is werk van de redactie.
- **Waarom:** de import en de redactie kunnen een gegeven blijven aanvullen zonder de tekst van een bron te verliezen.
- **Alternatieven:** de tekst vervangen door het nummer, wat de vergelijking met de bron weghaalt.
- **De rij:** de coördinaten staan in een paar (beide of geen), de naam is hoogstens 100 tekens.
  Een stadion dat verdwijnt, laat zijn wedstrijden zonder stadion (`ON DELETE SET NULL`), en een stadion met een thuisclub kan niet weg zonder eerst die rij weg te halen (`ON DELETE RESTRICT`).
