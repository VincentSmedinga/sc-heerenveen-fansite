# Een wedstrijd zonder score die de reader niet kan lezen, laat de import weg

- **Datum:** 6 december 2026
- **Besluit:** een wedstrijd van sc Heerenveen zonder score op de pagina die de reader niet kan lezen, laat de import weg met een waarschuwing (#1979).
  De rest van het seizoen wordt bewaard, en de lezing telt als geslaagd.
  - Dat geldt op elke pagina die de import leest: de competitie, de beker, de play-offs en de Europa League.
  - Zonder score betekent: geen score, geen verlenging en geen strafschoppen, ook niet in het blok dat een gestaakte wedstrijd afmaakt.
  - De waarschuwing noemt de ronde en de reden, in de uitvoer van de run en in `match_imports.last_warning`.
  - Een weggelaten wedstrijd die al in de database staat, blijft zoals hij is.
    De import ziet hem niet als een wedstrijd die Wikipedia heeft verwijderd.
  - Een gespeelde wedstrijd die de reader niet kan lezen, houdt het hele seizoen tegen, zoals eerst.
  - De controles op de wedstrijden en de stand draaien zoals eerst.
    Mist een controle daardoor een wedstrijd, dan faalt die controle.
    Op de pagina van de Europa League is dat altijd zo: die hoort bij een afgelopen seizoen en moet vier wedstrijden hebben.
- **Waarom:** een toekomstige wedstrijd heeft geen uitslag die verkeerd kan zijn.
  Eén onbekende schrijfwijze legde nu twee keer (#532 en #1979) alle nieuwe uitslagen en de stand dagen stil.
  Bij een gespeelde wedstrijd blijft een gok erger dan een fout.
- **Nadeel:** een weggelaten wedstrijd zonder ronde (een blok zonder kop) heeft geen sleutel.
  Staat hij al in de database, dan kan de import hem niet herkennen, en ziet hij hem als verwijderd.
  Een verwijdering wacht dan zeven dagen, zoals elke verwijdering.
- **Alternatieven:** alles blijven tegenhouden (het volgende onbekende blok legt alles weer stil).
  Alleen in de beker weglaten (de competitie en de play-offs houden dan hetzelfde risico).
