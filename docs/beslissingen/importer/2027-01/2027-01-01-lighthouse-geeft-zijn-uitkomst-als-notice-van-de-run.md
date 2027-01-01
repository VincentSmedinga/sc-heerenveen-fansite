# Lighthouse geeft zijn uitkomst als notice van de run

- **Datum:** 1 januari 2027
- **Besluit:** het script van de workflow Lighthouse zet zijn uitkomst als JSON in een notice met de titel `Lighthouse-uitkomst`, en de importer leest de annotaties van de run (#3065).
- **Waarom:** GitHub geeft annotaties van een openbare repository ook zonder sleutel, en de workflow heeft geen extra rechten nodig.
- **Alternatieven:** het artifact downloaden, dat vraagt een sleutel en uitpakken.
  De uitkomst op een branch zetten, dat vraagt schrijfrechten voor de workflow.
