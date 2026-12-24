# Een aflevering is een nieuwsregel

- **Datum:** 24 oktober 2026
- **Besluit:** een aflevering wordt getoond met `NewsItem`, met de naam van de podcast als bron.
  Er komt geen apart component voor een podcastregel.
- **Waarom:** een aflevering heeft dezelfde onderdelen als een bericht: een titel als link, een bron en een tijd.
  Een tweede component met dezelfde regel is code die hetzelfde doet.
  Komt er ooit iets bij dat alleen voor afleveringen geldt, zoals een duur, dan kan er een component bij.
- **Alternatieven:** een eigen component voor de podcastregel, zoals #20 voorstelde.
