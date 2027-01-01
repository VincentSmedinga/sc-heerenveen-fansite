# De toegang tot acceptatie staat in een eigen tabel

- **Datum:** 1 januari 2027
- **Besluit:** de toegang staat gehasht in `admin_access_passes`, los van `admin_sessions`.
  Opruimen en verlopen werken met dezelfde code als de sessies.
- **Waarom:** de toegang heeft eigen termijnen en een eigen cookie, en mag nooit toegang tot het beheer geven.
- **Alternatieven:** een kolom met een soort in `admin_sessions` (elke vraag naar een sessie moet die soort dan controleren).
