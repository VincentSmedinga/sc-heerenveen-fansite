# Een voorvoegsel blijft bij de achternaam, in het component en niet in de gegevens

- **Datum:** 27 december 2026
- **Besluit:** op het veld houdt `PitchSurname` een voorvoegsel of een voorletter bij het woord erna, zoals "Van der Demo" (#2765).
  Alleen als dat samen breder is dan het veld, breekt het tussen die woorden.
  De gegevens en de tekst van de naam veranderen niet.
- **Waarom:** een voorvoegsel alleen op een regel leest als een losse naam.
  Waar een naam mag breken, hangt af van de plek waar hij staat.
  In een tabel of een lijst geldt dit niet.
- **Alternatieven:** een vaste spatie in de gegevens (die komt dan overal terecht, ook in zoeken en sorteren); elk woord los laten breken.
