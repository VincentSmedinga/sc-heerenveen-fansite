# In een smalle tabel met namen of dagen blijven woorden heel, met minder ruimte opzij

- **Datum:** 27 december 2026
- **Besluit:** (#2747)
  - Een naam breekt pas met een streepje als er na het streepje minstens vier tekens overblijven (Chrome telt een komma mee).
  - Een dag of een ronde breekt nooit (`hf-data-table-whole`, met `hf-data-table-word` voor de ruimte; een seizoen heeft die niet).
  - In een smalle kaart hebben die tabellen en de tabellen met balken minder ruimte opzij, ook tussen cijfers.
- **Waarom:** op 320 pixels stonden er "Klaverboe / r", "Woens / dag" en "Stadi- / on".
- **Nadeel:** tussen twee cijfers staat daar 8 pixels in plaats van 16.
- **Alternatieven:** de tabel zijwaarts laten schuiven, waardoor de kolom verlies uit beeld raakt.
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): woorden blijven heel, maar de krappere ruimte vervalt.
