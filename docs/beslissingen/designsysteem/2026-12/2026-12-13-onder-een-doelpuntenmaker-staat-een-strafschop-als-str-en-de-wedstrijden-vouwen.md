# Onder een doelpuntenmaker staat een strafschop als "str.", en de wedstrijden vouwen mee met de plek

- **Datum:** 13 december 2026
- **Besluit:** de wedstrijden onder een rij van `TopScorersTable` krijgen de doelpunten als lijst (`minutes`: per doelpunt de minuut als tekst en of het een strafschop was), niet als één tekst (#2035).
  - **Strafschop:** na de minuut staat "str.", als `abbr` voor "Strafschop", zoals in `Match`.
    Een schermlezer hoort ", strafschop".
    Is de minuut onbekend, dan staat er "minuut onbekend str.".
  - **Legenda:** staat er in een geopende rij een strafschop, dan staat onder die wedstrijden "str.: strafschop".
  - **Eén regel:** een minuut en haar "str." staan op dezelfde regel, en de cel breekt alleen af tussen twee doelpunten.
    Van "minuut onbekend" houdt alleen het laatste woord vast aan "str.".
  - **Plek:** het blok met de wedstrijden maakt de tabel niet breder (`container` op het blok, hoogstens zo breed als wat je van de tabel ziet, en `position: sticky`).
    Onder 18 rem staat de dag boven de wedstrijd, en onder 12 rem staan ook de minuten eronder.
    Een schermlezer hoort dag en minuten één keer: de kolom of de regel in de cel van de wedstrijd is verborgen.
- **Waarom:** een strafschop is zo op de hele site te herkennen.
  Met drie kolommen schoof de tabel op een telefoon van 320 pixels zijwaarts zodra een rij openging (279 pixels in een blok van 254).
- **Alternatieven:** de minuten als tekst met "str." erin (dan hoort een schermlezer "str." en ontbreekt de afkorting); "strafschop" voluit in de kolom; de datumkolom altijd weglaten (op een breder scherm staat hij goed); de tabel in het blok omzetten naar blokken met CSS (dan kan een browser de tabel voor een schermlezer verliezen).
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): er zijn geen kolommen meer die meevouwen, en `minutes` heet nu `goals`.
  "minuut onbekend" vervalt, en "str." staat achter de stand (zie _"str." staat onder een doelpuntenmaker achter de stand_).
  De legenda en het blok dat de tabel niet breder maakt, blijven.
- **Later:** sinds 25 december 2026 staat de legenda zonder dubbele punt: "str. strafschop" (#2590).
