# Een kolom met getallen in een tabel met tekst staat rechts

- **Datum:** 22 december 2026
- **Besluit:** een kolom van `DataTable` met `appearance="text"` kan `numeric` zijn (#2385).
  De kop en de cellen staan dan aan het eind, op elke breedte, zoals in een tabel met getallen.
  Een kolom met `bar` heeft dat al, ook waar de balken wegvallen.
  Een kolom met een datum, een seizoen, een uitslag, gemengde gegevens of tekens (`mark`) krijgt het niet.
- **Waarom:** zonder dat staan de eenheden van punten, aantallen en gemiddeldes niet onder elkaar.
- **Alternatieven:** de tabel zelf laten raden aan de hand van de cellen (een cel is vaak al opgemaakte tekst, en een lege of nieuwe rij zou de kolom laten verspringen); per pagina CSS.
