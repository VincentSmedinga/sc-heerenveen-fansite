# Meer waarden staan in een tabel, labels in `wikidata_items`

- **Datum:** 8 november 2026
- **Besluit:** nationaliteiten en posities staan in `person_nationalities` en `person_positions`, elk met `person_id`, `item_id` en `position` (de volgorde van Wikidata, vanaf 0), en gaan weg met hun persoon.
  De namen van landen, plaatsen en posities staan één keer in `wikidata_items` (het Q-nummer en het label), en `persons.birth_place_id` wijst daarheen.
  De migratie `0052_add_wikidata_to_persons` voegt alleen toe en kan opnieuw draaien.
- **Waarom:** je kunt zo filteren ("alle Nederlanders") zonder JSON te lezen, en de API van Wikidata, die labels van meerdere items tegelijk geeft, is geweigerd.
- **Nadeel:** een label wordt niet ververst; een land dat van naam verandert, houdt zijn oude naam tot iemand de rij aanpast.
- **Alternatieven:** een JSON-kolom (korter, maar niet te doorzoeken).
