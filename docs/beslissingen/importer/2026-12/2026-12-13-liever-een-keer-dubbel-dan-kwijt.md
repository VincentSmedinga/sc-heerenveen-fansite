# Liever een keer dubbel dan kwijt

- **Datum:** 13 december 2026
- **Besluit:** de importer verstuurt eerst en bewaart daarna dat de mail weg is.
  De berichten van de mail staan al in de database, zodat de link van het begin af werkt.
  Kreeg minstens één ontvanger de mail, dan telt hij als verzonden.
  Kreeg niemand hem, dan probeert de volgende run het opnieuw, met hetzelfde nummer.
  Een fout in de stap is een waarschuwing: de import gaat door en de exitcode verandert niet.
- **Waarom:** stopt een run tussen versturen en bewaren, dan komt de mail nog een keer.
  Dat is minder erg dan een twijfelgeval dat niemand ziet.
- **Alternatieven:** eerst bewaren, dan versturen; per ontvanger bijhouden wat hij kreeg (meer persoonsgegevens en meer code).
