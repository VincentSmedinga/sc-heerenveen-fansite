# De importer zoekt een oude speler van de tegenstander op naam op Wikipedia

- **Datum:** 26 november 2026
- **Besluit:** de importer zoekt een speler van de tegenstander zonder persoon op naam op de Nederlandse Wikipedia, en controleert de club en het seizoen op Wikidata (#1678).
  Hij vraagt alleen `nl.wikipedia.org/wiki/…` en `Special:EntityData`, via de fetcher, met 250 milliseconden ertussen.
- **Waarom:** de `robots.txt` van `query.wikidata.org` verbiedt `/sparql`, dus een zoekopdracht "wie speelde bij deze club" kan niet.
  De pagina-informatie van een artikel en `Special:EntityData` mogen wel.
  Een speler zonder Nederlands artikel wordt toch geen persoon (22 november 2026).
- **Alternatieven:** de querydienst als uitzondering op onze regel over `robots.txt`.
