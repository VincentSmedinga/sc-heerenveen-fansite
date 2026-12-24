# Een run van de oude fansite laat zien wat hij zou doen, en stopt bij de eerste stap die faalt

- **Datum:** 8 november 2026
- **Besluit:** de opdracht controleert de bestanden voordat hij verbinding maakt, en neemt de lock van de import voor de hele run.
  Elke stap draait in een transactie van zichzelf: een stap die klaar is, blijft staan, en een stap die faalt laat niets achter.
  De run stopt bij de eerste stap die faalt, want de stappen erna bouwen erop.
  Met `--dry-run` delen alle stappen één transactie die aan het eind wordt teruggedraaid.
  De getallen zijn dan wat een echte run zou schrijven, ook voor een stap die leest wat de stap ervoor schreef.
  De opdracht schrijft één regel per stap met de getallen, en eronder een regel voor elke nieuwe club, gekoppelde club of overgeslagen rij.
- **Waarom:** het bestand van #875 komt uit een script en kan in de toekomst een andere vorm krijgen; dan mag er niets half geschreven zijn.
  Een dry run die echt de stappen draait, liegt niet over wat de volgende stap vindt.
- **Alternatieven:** een dry run die alleen telt zonder te schrijven (hij kan de afhankelijkheid tussen de stappen niet laten zien).
  Eén transactie voor de hele run (hij houdt rijen vast zolang de stappen langer worden).
