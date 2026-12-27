# Een kaart die de keuze van de pagina niet volgt, zegt dat onderaan

- **Datum:** 27 december 2026
- **Besluit:** een kaart mag de keuze bovenaan de pagina negeren als ze dat in de regel over de gegevens onderaan zegt (#2705).
  - De regel noemt wat de kaart telt en daarna "ook bij een andere keuze", zoals "Alle competities, ook bij een andere keuze".
    De woorden staan op één plek in de code (`whateverChosen` in `DataLine.tsx`).
  - Op de pagina van een speler zeggen de kaarten dat alleen als de pagina een keuze heeft.
  - Op een pagina zonder keuze zegt een kaart die niet alle wedstrijden telt wat ze wel telt, zoals "Alleen de beker".
- **Waarom:** anders verdwijnt een goede kaart, of liegt de keuze.
- **Alternatieven:** de kaart weglaten bij een andere keuze (dan verdwijnt een goede kaart); de kaart de keuze laten volgen (Mijlpalen en de opgetelde eindstanden bestaan alleen voor de Eredivisie); niets zeggen (de bezoeker leest de cijfers als die van de keuze).
