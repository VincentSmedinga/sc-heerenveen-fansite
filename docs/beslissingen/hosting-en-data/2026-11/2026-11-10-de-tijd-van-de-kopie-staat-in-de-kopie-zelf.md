# De tijd van de kopie staat in de kopie zelf

- **Datum:** 10 november 2026
- **Besluit:** een kleine tabel buiten het schema van de site, `acceptance_copy`, bewaart de tijd van de dump en van het laden, in UTC, en de opdracht toont die.
  De export schrijft de tabel als laatste, met daarna de regel `-- Export completed`; zonder die regel weigert de opdracht de kopie en haalt hij haar weg.
- **Waarom:** elke sessie die de kopie bevraagt, leest dan hoe oud de gegevens zijn, zonder een bestand ernaast.
  Een dump die halverwege stopt, mag niet op een hele kopie lijken.
- **Alternatieven:** een bestand naast de repository; alleen de uitvoer van de opdracht.
