# Een cel van `DataTable` kan woorden voor een schermlezer hebben

- **Datum:** 1 december 2026
- **Besluit:** een cel van een tabel met getallen kan de eigenschap `spoken` hebben: de woorden die een schermlezer zegt in plaats van de tekst (#1826).
  De tekst blijft voor het oog en is voor een schermlezer verborgen.
  De cel sorteert nog op zijn `sortValue`.
- **Waarom:** een streepje voor een ronde zonder wedstrijd zegt een schermlezer niets, en een voetnoot per streepje zet een sterretje in elke cel.
- **Alternatieven:** een `footnote` per cel (een sterretje bij elk streepje); een zin onder de tabel alleen (de cel zelf blijft stil).
