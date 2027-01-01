# De importer verzamelt de cijfers van de site en de pagina leest de database

- **Datum:** 1 januari 2027
- **Besluit:** elke run van de importer op acceptatie en productie meet het geheugen, de opslag en de twee nieuwste nachtelijke back-ups en zet ze in de database.
  Site › Stand leest alleen de database: geen verzoek naar buiten en geen bestanden van de host.
- **Waarom:** meten bij elk verzoek maakt de pagina traag en afhankelijk van diensten buiten ons (issue #3063).
- **Nadeel:** de cijfers zijn hoogstens een kwartier oud.
- **Alternatieven:** de site meet zelf bij elk verzoek.
