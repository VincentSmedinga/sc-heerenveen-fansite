# De index op de datum van de berichten is alleen voor de nieuwste koppen

- **Datum:** 23 december 2026
- **Besluit:** `items` krijgt een index op `published_at` en `id` (#2428).
  Alleen de koppen op de homepage en de eerste pagina van `/nieuws`, zonder gekozen bron, mogen hem gebruiken.
  De andere lijsten en tellingen van berichten in `queries.ts` zeggen `IGNORE INDEX`, ook in hun subqueries.
  Het beheer zegt het niet op zijn eigen tabel: daar was geen merkbaar verschil (211 en 221 milliseconden voor de getoonde koppen in Berichten).
  De migratie bouwt de index met `ALGORITHM=INPLACE LOCK=NONE`, zodat de import en de site ondertussen kunnen lezen en schrijven.
- **Waarom:** op een kopie van acceptatie (41.754 berichten) ging de homepage van 229 naar 43 milliseconden en de eerste nieuwspagina van 230 naar 70.
  Zonder de hints nam MariaDB de index ook elders, en dat was trager: de lijst van podcasts ging van 2 naar 287 milliseconden en de laatste pagina van het archief van 219 naar 340.
- **Alternatieven:** de index zonder hints (maakt andere pagina's trager); de hint ook weglaten op de tweede tot en met vierde nieuwspagina, die iets sneller zouden zijn (de grens schuift met de gegevens); de queries herschrijven of per bericht bewaren of het getoond wordt (veel groter).
