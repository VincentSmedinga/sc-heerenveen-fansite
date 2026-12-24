# De verzonnen wedstrijden komen alleen in een leeg seizoen

- **Datum:** 25 oktober 2026
- **Besluit:** de seed zet verzonnen wedstrijden en een verzonnen stand in het lopende seizoen, maar alleen als dat seizoen nog geen wedstrijden of stand heeft.
  De datums tellen vanaf het moment van de seed, dus het seizoen is altijd het lopende.
  De verzonnen uitslagen hebben geen `result_set_at`, zodat de import niet waarschuwt als hij ze vervangt.
- **Waarom:** de site zet de seed op acceptatie bij elke start (zie _De testbronnen staan alleen op acceptatie_).
  Zonder deze regel zouden de verzonnen wedstrijden de echte van Wikipedia bij elke start overschrijven.
  De eerste echte import vervangt de verzonnen wedstrijden en de verzonnen stand.
- **Alternatieven:** de verzonnen wedstrijden in een eigen seizoen zetten (de pagina's tonen dan niets in het lopende seizoen).
  De seed op acceptatie niet voor wedstrijden laten lopen (de toegankelijkheidscontrole heeft ze nodig).
- **Later:** zie _Een wijziging van Wikipedia krijgt een betrouwbaarheid, en een verdachte wijziging wacht_.
  De verzonnen wedstrijden worden vervangen omdat de import het seizoen nog nooit goed las (er staat geen pagina in `wikipedia_pages`), en niet omdat `result_set_at` leeg is.
