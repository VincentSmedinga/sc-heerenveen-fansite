# De versies van een artikel krijgen aaneengesloten nummers, en de rij van het artikel regelt de volgorde

- **Datum:** 25 oktober 2026
- **Besluit:** het nummer van een nieuwe versie is één meer dan het hoogste nummer van dat artikel (1 voor de eerste), en komt uit dezelfde opdracht die de rij toevoegt (`INSERT ... SELECT COALESCE(MAX(version), 0) + 1`).
  Twee dingen houden dat recht.
  - Wie een versie schrijft, heeft de rij van het artikel al vergrendeld met `SELECT ... FOR UPDATE`, zoals bij het publiceren, dus twee bewerkingen tegelijk gaan om de beurt.
  - De unieke sleutel op `(article_id, version)` weigert een tweede versie met hetzelfde nummer, ook als een aanroeper de vergrendeling vergeet: de transactie mislukt dan, en er komt geen dubbel nummer.
- **Waarom:** een nummer dat in de code wordt uitgerekend en dan wordt ingevoegd, kan met twee gelijktijdige bewerkingen twee keer hetzelfde worden.
  Het testen daarvan gebeurt met acht bewerkingen tegelijk, die de nummers 1 tot en met 9 zonder gat geven.
- **Alternatieven:** een teller in de tabel `articles` (nog een kolom die bij elke wijziging in de pas moet blijven); het nummer uit het `id` van de versie halen (niet aaneengesloten per artikel); alleen op de unieke sleutel vertrouwen (de tweede bewerking krijgt dan een fout in plaats van te wachten).
- **Kolommen:** de tabel heeft een eigen `id` en een unieke sleutel op `(article_id, version)`, zoals `items` dat doet met `(source_id, item_key)`.
  Beide foreign keys (het artikel en het account) hebben geen `cascade`: een artikel en een account verdwijnen niet, dus een versie ook niet.
