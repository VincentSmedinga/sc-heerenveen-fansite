# Een podcast is een bron, en een aflevering is een rij in `items`

- **Datum:** 24 oktober 2026
- **Besluit:** een podcast staat in het register als bron van het soort podcast, en zijn afleveringen staan in `items`.
  De lezer van RSS leest de feed; een eigen adapter komt er niet.
  De link van een aflevering is het element `link`, de pagina van de aflevering, en nooit de `enclosure`.
- **Waarom:** `feedsmith` leest podcastfeeds al (zie _Feeds lezen we met feedsmith_), en een aflevering heeft dezelfde velden als een bericht: een titel, een link, een GUID en een tijd.
  We hergebruiken zo de sleutel per bron, de ontdubbeling, de lock en de gezondheid.
  Een link naar het MP3-bestand stuurt de luisteraar langs de pagina van de maker, en die pagina is waar we naartoe willen verwijzen (principe 1).
- **Alternatieven:** eigen tabellen `podcasts` en `episodes`, zoals het prototype; dat is dubbele machinerie voor dezelfde velden.
  Of een eigen adapter voor podcasts; die zou niets lezen wat de huidige lezer niet leest.
