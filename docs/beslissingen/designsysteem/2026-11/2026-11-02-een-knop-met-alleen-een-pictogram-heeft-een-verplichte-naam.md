# Een knop met alleen een pictogram heeft een verplichte naam

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem heeft de pictogrammen `save` (een diskette) en `trash` (een prullenbak), en de knop `IconButton`.
  - `IconButton` laat alleen een pictogram zien en heeft een verplichte `label`.
    Die is zijn naam voor een schermlezer (`aria-label`) en de tekst die verschijnt als je er met de muis op blijft staan (`title`).
  - Hij is even groot als een `Button`, en zacht tenzij je iets anders kiest.
  - `Button` krijgt `icon="save"` voor "Opslaan".
    De bestaande knoppen veranderen niet.
- **Waarom:** een rij met "Weghalen" bij elk doelpunt is onrustig, en een prullenbak kent iedereen.
  Een naam die verplicht is, voorkomt een knop waar een schermlezer niets van zegt.
- **Nadeel:** `title` verschijnt niet met het toetsenbord of bij aanraking, dus de prullenbak moet zonder woorden duidelijk zijn.
  Daarom is het pictogram alleen voor wat iedereen kent.
- **Alternatieven:** een knop met tekst zoals het was; dat herhaalt het woord in elke rij.
  Een pictogram met tekst; dat is even breed als de tekst.
  Een eigenschap op `Button` die de tekst verbergt; dan verandert `Button` voor elke gebruiker, en de naam is niet verplicht.
