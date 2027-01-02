# Het zwarte thema gaat vanzelf uit en gaat voor de rode kop

- **Datum:** 2 januari 2027
- **Besluit:** het thema heeft altijd een laatste dag en is daarna vanzelf uit (#3081).
  - Bij het aanzetten is de dag een week verder ingevuld.
  - Het thema geldt op elke pagina, ook in het beheer en op de pagina van de poort van acceptatie.
  - Het gaat voor de rode kop van acceptatie.
  - Zonder database blijft de site zoals altijd.
- **Waarom:** zo blijft het niet per ongeluk aan, en je kunt het op acceptatie bekijken.
- **Gevolg:** de tabel `black_theme` heeft hoogstens één rij met de laatste dag.
- **Alternatieven:**
  - Een thema dat aan blijft tot iemand het uitzet.
  - De pagina van de poort blauw laten.
    Dan zijn de balken van de browser zwart boven een blauwe kop, of moet de layout daar apart beslissen.
