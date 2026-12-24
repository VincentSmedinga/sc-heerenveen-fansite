# Een pagina van Wikipedia heeft een rij per soort

- **Datum:** 9 november 2026
- **Besluit:** de sleutel van `wikipedia_pages` is de titel met de soort (`title`, `kind`), met de migratie `0059_wikipedia_page_per_kind` (#1002).
  Een pagina die twee imports lezen, heeft twee rijen, elk met een eigen `read_at` en `version`.
- **Waarom:** `Sc Heerenveen in het seizoen 2008/09 (mannen)` is de pagina van de selectie en nu ook die van de competitiewedstrijden.
  Met de titel alleen als sleutel schreef elke import de soort van de ander over, en dan miste `/wedstrijden` of de selectie zijn bronvermelding.
- **Alternatieven:** de rij van de selectie laten staan en de pagina niet bij de wedstrijden noemen (de bronvermelding van 34 wedstrijden ontbreekt dan); een kolom per gebruik op één rij (elke lezer van de tabel moet dan anders vragen).
