# Een persoon krijgt het Q-nummer en het paginanummer van het Nederlandse artikel

- **Datum:** 8 november 2026
- **Besluit:** `persons` krijgt `wikidata_id` (uniek, leeg toegestaan) en `wikipedia_page_id`, beide leeg tot de importer de persoon uit Wikidata heeft gelezen (#898).
  De titel blijft de sleutel voor de import.
  Twee personen met hetzelfde Q-nummer kunnen niet: de eerste houdt het, de tweede blijft leeg en de run waarschuwt.
- **Waarom:** het Q-nummer is de stabiele sleutel naar Wikidata en over talen heen, en het paginanummer komt uit hetzelfde verzoek.
- **Alternatieven:** alleen het Q-nummer; alleen het paginanummer (geeft geen weg naar Wikidata).
