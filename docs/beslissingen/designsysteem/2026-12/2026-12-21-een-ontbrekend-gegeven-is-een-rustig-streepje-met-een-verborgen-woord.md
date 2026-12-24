# Een ontbrekend gegeven is een rustig streepje met een verborgen woord

- **Datum:** 21 december 2026
- **Besluit:** een cel van `DataTable` kan `{ missing: 'niet bekend' }` zijn (#2306).
  Ze toont een streepje (`–`, voor het oog) in de kleur van secundaire tekst en bevat een verborgen woord, zoals "niet bekend" of "geen keeper", dat de pagina meegeeft.
  - **Het sorteren:** zo'n cel telt als een lege cel en staat bij elke richting achteraan.
  - **Niet rood:** het is niet het teken van `DataTable.Mark`, dat de redactie in het beheer op ontbrekend werk wijst.
- **Waarom:** de bezoeker ziet een rustig streepje, en een schermlezer hoort wat er ontbreekt: het streepje alleen zegt dat niet.
- **Alternatieven:** hetzelfde rode teken (het zegt een bezoeker dat er iets mis is, terwijl er niets mis is met de tabel); `{ sortValue: null, spoken, text: '–' }` (kan al, maar dan geeft elke pagina het streepje zijn eigen kleur).
- **Later:** het besluit in _Het teken in een `DataTable` zegt dat er iets ontbreekt, en is rood_ blijft staan voor de redactie.
