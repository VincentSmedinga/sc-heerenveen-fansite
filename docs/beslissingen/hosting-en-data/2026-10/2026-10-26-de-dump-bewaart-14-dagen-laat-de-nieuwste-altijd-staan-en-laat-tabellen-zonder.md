# De dump bewaart 14 dagen, laat de nieuwste altijd staan, en laat tabellen zonder blijvende gegevens leeg

- **Datum:** 26 oktober 2026
- **Besluit:** het opruimen rekent met de datum in de naam van het bestand (`<database>-<datum>T<tijd>Z.sql.gz`, in UTC) en niet met de datum van het bestand.
  - Het gebeurt na een dump die lukte, en een mislukte dump laat de oude dumps staan.
  - Het raakt alleen bestanden met de naam van deze database, dus andere bestanden en de dumps van een andere database blijven.
  - De nieuwste dump gaat nooit weg, ook niet als hij oud is.
  - De dump bevat van `visitor_salts`, `visitor_hashes`, `discussions`, `admin_sessions` en `admin_login_links` alleen de structuur, in een tweede aanroep van `mysqldump` met `--no-data`.
  - De opdracht weigert een map in `public_html` en een bestaande map die andere accounts kunnen lezen, en verandert de rechten van een bestaande map niet.
  - Een dump krijgt eerst de naam `….partial` en wordt pas na de controle op de regel `-- Dump completed` omgenoemd.
- **Waarom:** de naam blijft kloppen als iemand een bestand kopieert of aanraakt.
  Als cron stopt, mag het opruimen de laatste dump niet weghalen.
  Het zout en de kenmerken van de bezoekers van de dag gooit de site aan het eind van de dag weg (zie _We tellen paginaweergaven en unieke bezoekers per dag_); in de dumps zouden ze 14 dagen blijven, en met het zout zijn de kenmerken terug te rekenen naar adressen.
  De schermnaam bij een discussie vervangt de importer bij elke run (zie _We tonen de schermnaam van de laatste reageerder, als gewone tekst_), en een teruggezette sessie of inloglink zou een toegang herstellen die na de dump is ingetrokken.
  De importer vult de discussies binnen een kwartier opnieuw, en een sessie maak je door opnieuw in te loggen.
  Een map die we zelf niet maakten, zoals de thuismap, kan de site breken als we haar rechten wijzigen.
- **Alternatieven:** `--ignore-table-data`, dat alleen de `mysqldump` van MariaDB kent; alles dumpen en deze tabellen leeg laten bij het terugzetten (de gegevens zouden dan wel in het bestand staan); de rechten van een bestaande map zelf zetten.
- **Later:** sinds _De dump laat sessies en links van supporters leeg, en houdt hun accounts_ (21 november 2026) laat de dump ook `supporter_sessions`, `supporter_login_links`, `supporter_email_changes` en `supporter_login_attempts` leeg.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): `visitor_salts` en `visitor_hashes` bestaan niet meer en staan niet meer in de lijst van tabellen zonder rijen.
- **Later:** sinds _De nachtelijke run wijst zijn eigen dump aan, en alleen die telt_ (1 januari 2027) heet een dump van de nachtelijke cronjob `<database>-<datum>T<tijd>Z-nightly.sql.gz`; het opruimen gaat voor beide namen hetzelfde.
