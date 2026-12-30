# Een speler die niet in de selectie van het seizoen staat, maakt de stap aan

- **Datum:** 22 december 2026
- **Besluit:** de stap zoekt een speler van ons op naam in de selectie van het seizoen, dan op de naam van zijn persoon, en dan in een korte lijst schrijfwijzen (#2338).
  Staat hij nergens en is het seizoen eerder dan 2025/26, dan maakt de stap hem aan: een rij in `players` met de bron `verslag`, zonder rugnummer, met de naam en de positie uit de bestanden.
  Bestaat er precies één persoon met die naam, dan wijst de rij daarheen en krijgt de speler de naam van die persoon, niet de schrijfwijze van de bestanden (op verzoek van de projecteigenaar).
  Elke aangemaakte speler staat in het logboek.
  Voor 2025/26 stopt de stap op een naam die niet past, zoals bij #2174.
- **Waarom:** de selecties van Wikipedia zijn voor deze seizoenen niet compleet: 21 van de 167 spelers ontbreken of staan onder een andere naam.
  Stoppen op elke naam zou de import voor vijf seizoenen laten vastlopen.
- **Alternatieven:** stoppen op elke naam die niet past (de redactie zou eerst ongeveer twintig spelers moeten toevoegen); de spelers weglaten en hun wedstrijd `bezig` laten.
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
