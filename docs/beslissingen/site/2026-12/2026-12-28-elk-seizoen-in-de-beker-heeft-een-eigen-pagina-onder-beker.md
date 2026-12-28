# Elk seizoen in de beker heeft een eigen pagina onder Beker

- **Datum:** 28 december 2026
- **Besluit:** `/wedstrijden/beker/<seizoen>` toont de bekerwedstrijden en de spelers van een seizoen (#2805).
  `/wedstrijden/beker` blijft het overzicht, dus ook het seizoen van nu heeft een adres met zijn jaren.
  De twee kolommen zijn even breed en de spelerskaart is zachtblauw.
  De sitemap noemt de seizoenspagina's niet.
- **Waarom:** in Per seizoen staat van een seizoen maar één regel.
  De tabel heeft evenveel ruimte nodig als de wedstrijden, en de andere seizoenspagina's staan ook niet in de sitemap.
- **Alternatieven:** de link naar de kaart op Wedstrijden houden; een smalle kolom; een witte kaart zoals op Speeltijd; de pagina's in de sitemap zetten.
- **Keuzes bij het bouwen:**
  - **De spelerskaart is een eigen component** (`CupSeasonPlayersCard`), naast de kaart op Spelers.
    Hij heeft geen knop voor een afbeelding en geen regel met wie niet speelde: die horen bij de selectie van een heel seizoen.
  - **Kaarten zonder opstellingen:** de kolommen geel en rood staan er alleen als een speler in de beker een kaart kreeg.
    Een kolom met alleen nullen zou iets zeggen dat we niet weten.
  - **Ontbrekende doelpuntenmakers:** zonder opstellingen zegt de regel onder de tabel ook van hoeveel wedstrijden we ze niet kennen.
  - **De tab Beker** leest de wedstrijden alleen als het adres een seizoen heeft.
    Lukt dat niet, dan opent hij alle seizoenen.
- **Later:** zie _De Johan Cruijff Schaal hoort ook op de seizoenspagina van de beker_ (28 december 2026): de pagina toont en telt ook de Schaal.
  Hoe ver we kwamen blijft alleen de KNVB Beker.
- **Later:** sinds 28 december 2026 heet de spelerskaart "Spelers" (`SeasonPlayersCard`); zie _De kaart met de spelers op de seizoenspagina's heet "Spelers"_ (#2823).
