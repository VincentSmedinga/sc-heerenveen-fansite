# De importer van het archief houdt de rij van een speler, ook als zijn naam anders gespeld is

- **Datum:** 4 december 2026
- **Besluit:** de stap `opstellingen` van `import:old-site` koppelt een opgeslagen speler van ons eerst op zijn rij in `players` (`player_id`), en pas dan op team en naam (#1937).
  Zo past hij de rij van een speler met een nieuwe schrijfwijze van zijn naam aan, en houdt die rij haar id, haar plek en haar doelpunten, kaarten en wissels.
  Een speler zonder rij in `players` en een tegenstander koppelt hij op naam, zoals eerst.
  Hij schrijft de volgorde van het archief per team in `match_appearances.place`.
  Een rij waarvan alleen de naam of de plek verschilt, past hij aan, en dan telt het verslag als gewijzigd.
  Rijen die niet meer in het archief staan, haalt hij weg voordat hij de andere aanpast, zodat een speler nooit twee rijen in een wedstrijd heeft.
- **Waarom:** de spelerssleutel van het archief (seizoen en naam) wijst via elke schrijfwijze van een speler naar dezelfde rij in `players`.
  Bij het samenvoegen van twee schrijfwijzen gaat de opstelling mee naar die rij.
  Zonder die koppeling verdween de rij en kwam er een nieuwe achteraan, en raakten de wissels en kaarten hun id kwijt.
- **Alternatieven:** alleen op naam koppelen en de plek met `place` herstellen (de rij krijgt toch een nieuw id, en haar wissels en kaarten worden opnieuw gemaakt); op de spelerssleutel zelf koppelen (die bevat de naam, dus verandert hij mee).
- **Later:** sinds 20 december 2026 schrijft de stap in een verslag met een formatie elke linie van onze basisspelers in de omgekeerde volgorde van het archief (#2221, zie _De import van het archief draait elke linie van een formatie om_).
