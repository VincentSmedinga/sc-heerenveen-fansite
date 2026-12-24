# Onze verbindingen zetten `innodb_snapshot_isolation` uit

- **Datum:** 24 december 2026
- **Besluit:** `connect` in `@fansite/db/client` zet op elke nieuwe verbinding `innodb_snapshot_isolation` uit.
- **Waarom:** in MariaDB 11.8 staat die instelling standaard aan.
  Wijzigt een transactie dan een rij die een ander na haar eerste leesactie veranderde, dan faalt ze met fout 1020.
  Zes tests van de importer faalden zo, rond een redacteur die een bericht verbergt tijdens een import.
  Onze transacties rekenen op het gedrag van 10.11: ze gaan verder met de nieuwste rij.
- **Nadeel:** we zien niet de strengere controle die 11.8 biedt.
- **Alternatieven:** elke transactie opnieuw proberen bij fout 1020; dat vraagt een wijziging op meer plekken en een nieuwe test per plek.
  Of de instelling op de server uitzetten; op de gedeelde hosting kunnen we dat niet, en dan verschillen de tests van de host.
