# De kopie laadt met de client uit de container van Docker

- **Datum:** 10 november 2026
- **Besluit:** `pnpm db:pull-acceptance` geeft de dump aan `mariadb` in de container van `docker compose`, tenzij `MYSQL_COMMAND` een eigen client noemt.
  Daarna leest de opdracht de tabel `acceptance_copy` terug uit de database van `DATABASE_URL`, en stopt hij als die er niet is.
- **Waarom:** de computer van de projecteigenaar heeft geen `mysql` of `mariadb`, en de container is er al voor de lokale database.
  De controle achteraf vangt een client die in een andere server laadt.
- **Alternatieven:** een client laten installeren (een stap meer voor één opdracht); de dump zelf in statements knippen en met `mysql2` laden (een eigen parser voor wat de client al kan).
