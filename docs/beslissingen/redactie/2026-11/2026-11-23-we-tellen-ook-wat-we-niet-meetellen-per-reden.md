# We tellen ook wat we niet meetellen, per reden

- **Datum:** 23 november 2026
- **Besluit:** de site telt per dag en reden hoeveel verzoeken voor een pagina niet meetellen (`bot`, `geen-taal`, `niet-volgen`, `vooruitladen`), en toont dat op `/beheer/bezoek` in de kaart Niet meegeteld, voor de laatste 7 en 30 dagen.
  De tellers staan in de tabel `visit_exclusions` (migratie `0113_add_visit_exclusions`) met alleen `day`, `reason` en `requests`, en blijven zolang de site bestaat.
  Een verzoek telt hier alleen als het anders een paginaweergave was geweest (een GET voor HTML van een pad dat we tellen, bij een artikel of club die bestaat), en krijgt de eerste reden die past, in de volgorde hierboven.
- **Waarom:** een bezoekersaantal dat je niet kunt controleren, vertrouw je niet.
  Met deze tellers zie je hoe groot de rest is, zonder iets over de verzoeken zelf te bewaren: geen adres, geen browsertekst en geen pad, ook niet in het logboek.
- **Alternatieven:** niets tellen en de logboeken van de host lezen (bevatten volledige IP-adressen, en bewaren maar één dag); een voorbeeld van elke browsertekst bewaren (breekt de belofte dat de browsertekst nergens staat).
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de tabel `visit_exclusions` en haar tellers zijn weg.
