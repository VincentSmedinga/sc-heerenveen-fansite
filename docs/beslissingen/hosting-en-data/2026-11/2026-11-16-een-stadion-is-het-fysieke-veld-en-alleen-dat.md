# Een stadion is het fysieke veld, en alleen dat

- **Datum:** 16 november 2026
- **Besluit:** een stadion is het veld zelf, en een stadion is een rij in `stadiums` (#1297, uit de reeks van #1300).
  Verhuist een club, dan is het nieuwe veld een nieuw stadion.
  Krijgt een stadion een andere naam, dan krijgt het een naam erbij in `stadium_names`.
  sc Heerenveen speelde in Sportpark Noord, dat in 1986 Abe Lenstra Stadion werd, en verhuisde op 20 augustus 1994 naar een nieuw stadion dat dezelfde naam hield.
  ADO Den Haag verhuisde van het Zuiderpark naar een nieuw veld, dat om de paar jaar een sponsornaam kreeg.
- **Waarom:** naam, plek en gebruikende club veranderen los van elkaar.
- **Alternatieven:** een stadion als naam met een periode per club, zoals `club_stadiums` dat doet, die geen verhuizing van een gelijknamig stadion kan uitdrukken.
- **Later:** `club_stadiums` bleef zoals hij was tot #1301; zie _De tabel `club_stadiums` gaat weg, en de naam van de dag komt uit `stadium_names`_ (16 november 2026).
