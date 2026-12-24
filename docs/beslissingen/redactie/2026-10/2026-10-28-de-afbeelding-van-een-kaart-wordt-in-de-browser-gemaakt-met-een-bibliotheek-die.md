# De afbeelding van een kaart wordt in de browser gemaakt, met een bibliotheek die pas bij een klik laadt

- **Datum:** 28 oktober 2026
- **Besluit:** een kaart met de knop maakt zijn PNG in de browser van de bezoeker, met een kleine bibliotheek met een vrije licentie die pas bij de eerste klik wordt geladen (`import()`).
  Er gaat niets naar een server en niets naar een ander domein.
- **Waarom:** zo uploaden we niets en volgen we niemand, en de afbeelding is de kaart zoals de bezoeker hem ziet, in zijn thema.
  Een server zou hem opnieuw moeten tekenen, en een gedeelde hosting heeft geen browser om een pagina te fotograferen.
  Dynamisch laden houdt elke pagina even snel.
- **Alternatieven:** de kaart op de server opnieuw tekenen met `ImageResponse` (een tweede ontwerp per kaart, met minder CSS).
  Alles zelf op een canvas tekenen (de tabel, de donut en de staafjes opnieuw in code).
  Een dienst van een derde partij (we sturen dan gegevens weg).
