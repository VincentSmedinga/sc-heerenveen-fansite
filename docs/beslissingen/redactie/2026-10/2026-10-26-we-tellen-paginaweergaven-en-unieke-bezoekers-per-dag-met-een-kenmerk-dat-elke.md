# We tellen paginaweergaven en unieke bezoekers per dag, met een kenmerk dat elke dag wisselt

- **Datum:** 26 oktober 2026
- **Besluit:** de site telt zelf, op de eigen server, paginaweergaven per pagina en unieke bezoekers per dag.
  Een unieke bezoeker is een kenmerk van IP-adres en browsertekst met een zout dat voor die dag willekeurig is.
  Het zout en de kenmerken verdwijnen als de dag voorbij is; alleen de tellers blijven.
- **Waarom:** het antwoord op "hoeveel bezoekers" vraagt dat je dezelfde bezoeker binnen een dag herkent, maar niet over dagen.
  Een kenmerk dat elke dag verandert, doet dat.
  Zo volgen we niemand, en een eigen teller vraagt niets van een derde.
- **Alternatieven:** alleen paginaweergaven (nog privacyvriendelijker, maar "hoeveel bezoekers" blijft dan onbeantwoord); een dienst van derden zoals Google Analytics (breekt onze belofte); de logbestanden van de hosting lezen (we hebben ze niet in handen en ze bevatten IP-adressen).
- **Hoe:**
  - Vier tabellen (migratie `0014_add_visit_counters`): `page_views` (een teller per dag en pad), `daily_visitors` (een teller per dag), `visitor_salts` (het zout van de dag) en `visitor_hashes` (de kenmerken van de dag).
    Alleen de eerste twee blijven.
    De klikken op links (#292) en de cijfers in het beheer (#293) bouwen hierop: zij lezen de tellers en gebruiken het zout en de kenmerken van de dag opnieuw.
  - Het kenmerk is de HMAC-SHA-256 (hex) van het adres en de browsertekst, met het zout van de dag als sleutel.
    Het zout is 32 willekeurige bytes (hex) en staat in de database, omdat de host meer processen kan starten die hetzelfde zout moeten gebruiken.
    Het eerste verzoek van een dag in een proces maakt het zout (`INSERT IGNORE`, dan lezen: wie eerst is wint) en gooit de gegevens van eerdere dagen weg.
  - Een bezoeker telt als `INSERT IGNORE` in `visitor_hashes` een rij toevoegt; dan gaat `daily_visitors` met één omhoog.
  - Een dag is een dag in Nederland (Europe/Amsterdam), zoals een bezoeker hem kent, en niet in UTC.
  - Het weggooien van het zout en de kenmerken van alle dagen vóór vandaag gebeurt op twee plekken, door dezelfde functie (`removeVisitorData`): bij het eerste verzoek van een nieuwe dag, en bij elke run van de import, dus ook op een dag zonder bezoekers.
    Een verzoek dat vlak voor middernacht begon kan zijn kenmerk nog na het weggooien schrijven; de volgende run van de import (hoogstens een kwartier later) haalt het weg.
  - Het IP-adres en de browsertekst staan nergens: niet in een tabel, en niet in het logboek.
    Een fout bij het tellen logt alleen de reden (`reasonOf`), nooit het verzoek.
- **Let op:** zolang de dag duurt, staan het zout en de kenmerken samen in de database.
  Wie de database kan lezen, kan met het zout alle IPv4-adressen proberen en zo een kenmerk terugrekenen naar een adres.
  Dat vraagt toegang tot de database, en na de dag is het zout weg.
  De privacypagina zegt het ook: tot het einde van de dag staan het getal (het zout) en de codes (de kenmerken) in onze database.
- **Rechtsgrond:** de Builder nam gerechtvaardigd belang aan (we willen weten of de site gelezen wordt, en we houden geen persoonsgegevens langer dan de dag).
  Toestemming is niet nodig, omdat er niets op het apparaat van de bezoeker staat.
  Een jurist heeft dit niet bekeken.
- **Later:** zie _We tellen ook wat we niet meetellen, per reden_ (23 november 2026): de tabel `visit_exclusions` komt erbij, met alleen dag, reden en aantal.
  En de logbestanden van de host zijn wel te lezen, alleen niet voor ons doel: de redactie kan ze zien in het beheerpaneel van de host, en de privacyverklaring zegt dat nu.
  En zie _We tellen van pagina naar pagina als totalen, met een herkomstsoort_ en _We tellen de soort browser, het besturingssysteem en het apparaat per bezoeker per dag_ (23 november 2026): twee tabellen komen erbij, en "alleen paginaweergaven en unieke bezoekers" klopt niet meer.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de teller, zijn code en de tabellen zijn weg, en de privacypagina zegt dat de site niet telt.
