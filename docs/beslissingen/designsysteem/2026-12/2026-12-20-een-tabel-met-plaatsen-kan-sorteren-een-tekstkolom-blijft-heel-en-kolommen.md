# Een tabel met plaatsen kan sorteren, een tekstkolom blijft heel en kolommen kunnen weg zonder knop

- **Datum:** 20 december 2026
- **Besluit:** drie keuzes in `DataTable`, voor de scheidsrechters in Nederland (#2244).
  Bestaande tabellen veranderen niet.
  - `sortablePlaces` laat een tabel met een plaats in elke rij sorteren.
    De plaats sorteert zelf niet, en na het sorteren staat ze in elke rij, zonder ⋮.
  - Een kolom met `text: true` in een tabel met cijfers begint links, breekt niet af en gaat niet onder de naam.
  - `DataTable.More` met `button={false}` verbergt de kolommen met `more` op een smalle kaart, zonder knop, ook zonder JavaScript.
- **Waarom:** de tabel van de pagina sorteert en houdt de plaats op aantal wedstrijden.
  De kaart op een telefoon toont de jaren en het aantal, en de pagina heeft de rest.
- **Alternatieven:** een eigen tabel in de site; de plaats als gewone kolom (dan verliest een schermlezer "gedeeld"); de knop houden op de kaart.
