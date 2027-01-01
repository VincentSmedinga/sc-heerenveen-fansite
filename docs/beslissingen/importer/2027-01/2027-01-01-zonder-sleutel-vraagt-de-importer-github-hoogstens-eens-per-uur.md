# Zonder sleutel vraagt de importer GitHub hoogstens eens per uur

- **Datum:** 1 januari 2027
- **Besluit:** de sleutel `GITHUB_READ_TOKEN` is optioneel en mag alleen openbare gegevens lezen (#3065).
  - **Met sleutel** vraagt elke run van de importer.
  - **Zonder sleutel** vraagt hij hoogstens eens per 55 minuten, en meteen na een mislukking of een nieuwe versie op de host.
- **Waarom:** zonder sleutel zijn er 60 verzoeken per uur voor het hele adres van de host, dus ook voor de buren en voor acceptatie.
  Een keer vragen kost ongeveer vier tot veertien verzoeken.
- **Nadeel:** zonder sleutel zijn de cijfers van GitHub tot een uur oud.
- **Alternatieven:** een verplichte sleutel, dan wacht de pull request op een stap op de host.
