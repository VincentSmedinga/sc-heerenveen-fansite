# De wedstrijden onder een invaller komen uit dezelfde vraag als zijn aantal

- **Datum:** 14 december 2026
- **Besluit:** `readPlayerReportStats` geeft bij elke speler de wedstrijden van `substituteGoals`, met de minuut van de wissel en alle doelpunten van de wedstrijd (#2098).
  De pagina haalt de datum, de tegenstander en de uitslag uit de wedstrijden van het seizoen, op competitie en ronde.
  Er is geen migratie, en voor de cijfers geen extra vraag aan de database.
  Voor de links haalt de pagina de adressen van de wedstrijdpagina's op, zoals onder een doelpuntenmaker.
- **Waarom:** zo tellen de doelpunten onder de rijen altijd op tot het getal in de kaart.
  Een doelpunt hoort in het verslag bij een speler via de opstelling, en de doelpunten van het seizoen kennen die koppeling niet.
- **Alternatieven:** de doelpunten van het seizoen op `playerId` zoeken (die kan afwijken van de speler in de opstelling, dan klopt het getal niet); een aparte vraag voor deze kaart.
