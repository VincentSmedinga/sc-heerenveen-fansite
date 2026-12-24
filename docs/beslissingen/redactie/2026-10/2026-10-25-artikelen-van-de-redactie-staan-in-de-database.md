# Artikelen van de redactie staan in de database

- **Datum:** 25 oktober 2026
- **Besluit:** artikelen van de redactie staan in de database, in een eigen tabel `articles`, en niet als bestanden in de code.
- **Waarom:** de redactie bestaat uit vrijwilligers die het beheer gebruiken.
  Een artikel in de code vraagt voor elk woord een release.
  In de database kan het beheer het schrijven, en blijft er een logboek van wie wat deed.
- **Alternatieven:** een pagina in de code (sneller te bouwen, maar elke wijziging is een release en een vrijwilliger kan het niet zelf); een bericht in de tabel `items` met onze eigen naam als bron (hergebruikt veel, maar het filter, het verbergen en de vijf kaarten gaan er dan over, en een artikel is geen kop met een link).
