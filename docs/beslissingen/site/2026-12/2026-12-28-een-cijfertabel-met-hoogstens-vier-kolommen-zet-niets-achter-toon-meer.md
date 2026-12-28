# Een cijfertabel met hoogstens vier cijferkolommen zet niets achter "Toon meer"

- **Datum:** 28 december 2026
- **Besluit:** de tabel die de kolommen kiest, zet bij weinig kolommen niets achter de knop (#2812).
  - **Per seizoen:** met hoogstens vier cijferkolommen naast het seizoen staan ze er allemaal, zonder knop.
  - **`PlayerFiguresTable`:** dezelfde regel, dus zonder opstellingen staan de doelpunten en de kaarten er meteen.
  - **Vijf kolommen of meer:** dezelfde kolommen gaan achter de knop als eerst.
- **Waarom:** hoogstens vier cijferkolommen passen naast het seizoen op een telefoon van 320 pixels.
  `DataTable.More` kan niet weten of een kolom past zonder te meten in de browser.
- **Alternatieven:** met JavaScript meten (de knop verschijnt dan pas na de meting; afgewezen op 25 en 27 december 2026); de drempel voor elke tabel verlagen (brede tabellen schuiven dan opzij).
