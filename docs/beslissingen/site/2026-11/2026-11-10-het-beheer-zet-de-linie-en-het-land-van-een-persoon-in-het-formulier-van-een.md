# Het beheer zet de linie en het land van een persoon in het formulier van een speler

- **Datum:** 10 november 2026
- **Besluit:** het formulier van een speler heeft onder "Wie" de velden "Linie" en "Land", elk met de keuze "Onbekend" (#1051).
  Een waarde die afwijkt van wat de persoon heeft, krijgt de bron `manual`, en de importer vervangt hem nooit.
  Leegmaken haalt de waarde en de bron weg, zodat de importer hem bij de volgende run weer aanvult.
  Een waarde die de redacteur niet verandert, houdt zijn bron.
  De wijziging staat in het logboek van het beheer, in de regel van de speler (`player.edit` of `player.add`): "linie van de persoon: geen → verdediger".
  "Positie" onder "In dit seizoen" blijft het veld voor een seizoen dat afwijkt.
- **Eigen keuzes bij het bouwen:**
  - **Toevoegen:** het formulier dat een speler toevoegt, weet niet wat een persoon uit de lijst al heeft.
    "Onbekend" laat daar dus staan wat de persoon heeft, en alleen een gekozen waarde verandert iets.
  - **Geen persoon:** een speler zonder persoon heeft de twee velden niet.
    Krijgt hij in dezelfde keer een persoon, via een Wikipedia-pagina, dan houdt die persoon wat hij heeft.
  - **Het land** is een gewone keuzelijst op de Nederlandse naam, met de landcode erachter: "Nederland (NL)".
    De namen komen uit `Intl.DisplayNames` op de server, en de codes uit `@fansite/shared/countries`.
    Een keuzelijst van de browser werkt met toetsenbord en schermlezer, en wie de eerste letters typt, vindt het land.
  - **Samenvoegen:** voegt de importer twee personen samen, dan gaat een linie of land van de redactie voor op een van een andere bron.
- **Waarom:** de redactie verbetert zo één keer wat voor elk seizoen geldt, op de plek waar ze de speler al aanpast.
- **Alternatieven:** een eigen pagina per persoon (meer dan dit issue vraagt; de werklijst van #1053 komt daarvoor).
  Een zoekveld met suggesties voor het land (vraagt JavaScript en eigen toetsenbordgedrag, voor een lijst die de browser al goed bedient).
  Een bestand met Nederlandse landnamen in de repository (250 namen die de runtime al kent).
