# De site is installeerbaar, zonder service worker

- **Datum:** 24 oktober 2026
- **Besluit:** de site krijgt een favicon en een manifest, zodat hij als app te installeren is.
  Er komt geen service worker, dus geen offline gebruik en geen pushmeldingen.
- **Waarom:** het icoon op het beginscherm en een eigen venster kosten weinig, en er is geen risico op pagina's die in de cache verouderen.
  Bij een nieuwsverzamelaar zonder de artikelen zelf is offline lezen van koppen weinig waard.
  Pushmeldingen vragen een sleutel, het bewaren van abonnementen (persoonsgegevens) en sturen elk bericht via de pushdienst van Google, Apple of Mozilla.
  Dat past niet bij "we laten bezoekers met rust".
- **Alternatieven:** een service worker die de homepage bewaart voor offline gebruik; daarover besluiten we later.
  Of pushmeldingen; die doen we niet.
- **Later:** zie _Een service worker bewaart één pagina voor als er geen verbinding is_ (3 december 2026): er komt wel een service worker, maar alleen voor die ene pagina.
  Offline lezen en pushmeldingen blijven uit.
