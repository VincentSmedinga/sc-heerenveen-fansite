# Op papier schuift een tabel niet, en een te brede tabel wordt kleiner

- **Datum:** 14 december 2026
- **Besluit:** op papier wordt niets zijwaarts afgesneden, en een te brede tabel wordt kleiner (#2112).
  - **Niet schuiven:** het vlak om een tabel schuift op papier niet.
    Een tabel die de lezer opzij had geschoven, begint bij de eerste kolom.
  - **Niets vast en niets verborgen:** de regels die kolommen vastzetten of achter "Toon meer" verbergen, staan in `@media screen`.
    Op papier zijn alle kolommen er, zonder de knop.
  - **Kleiner:** `TableScroll` meet bij `beforeprint` elke tabel in een eigen schuifvlak op 558 pixels, de ruimte in een kaart op A4 staand met marges van 1,27 cm.
    De kolommen achter "Toon meer" (`DataTable.More`) tellen daarbij mee.
    Is de tabel dan breder, dan krijgt ze `zoom`, tot niet minder dan 80 procent.
    Een tabel die past, houdt haar maat.
  - **Namen op één regel:** een te brede tabel met vaste kolommen houdt voor de namen 8 em vrij, zoals op een telefoon.
    De eeuwige Eredivisiestand komt daarmee op 83 procent, met de meeste clubs op één regel.
    Tijdens het meten geldt dit door `data-measuring="paper"`, een regel in `hf.components`, want de pagina is dan nog op het scherm.
  - **Sorteren:** de kop van een kolom die sorteert, heeft op papier geen onderstreping.
    Het pijltje van de gesorteerde kolom blijft.
- **Waarom:** op papier kun je niet schuiven en niet op een knop drukken.
  CSS kan niet zien of een tabel te breed is, en Firefox past op papier geen containerquery toe.
- **Nadeel:** het verkleinen werkt niet zonder JavaScript.
  De ruimte is die van A4 staand: met ander papier of andere marges kan een brede tabel net niet passen.
- **Alternatieven:** liggend afdrukken (de lezer moet het zelf kiezen); kolommen weglaten; een vaste `zoom` voor tabellen met veel kolommen (verkleint ook een tabel die past); zonder de 8 em op 88 procent (dan breken veel namen, ook "sc Heerenveen").
- **Later:** sinds 14 december 2026 is de tekst op papier kleiner (#2128).
  `TableScroll` meet op 644 pixels van het scherm, voor 564 op papier, en een ranglijst met vaste kolommen altijd met de ruimte voor de namen.
  De eeuwige stand komt op 95 procent.
  De 8 em voor de namen geldt nu alleen voor een ranglijst met plaatsen, niet voor een andere tabel met vaste kolommen.
  Zie _Op papier is de tekst 87,5 procent van de maat op het scherm_.
- **Later:** Firefox past een containerquery op papier wel toe, maar deelt de pagina daarna niet opnieuw in (14 december 2026, #2121).
  Aan dit besluit verandert niets: CSS kan niet zien of een tabel te breed is.
- **Later:** `TableScroll` meet een tabel terwijl de pagina nog op het scherm is (16 december 2026, #2167).
  Rijen die daar achter de knop van `ShowAll` ("Toon alle") verborgen zijn, tellen daarom niet mee.
  Op papier staan ze er wel, dus een brede naam in zo'n rij kan de tabel te breed maken.
- **Later:** sinds 26 december 2026 (#2665) tellen ook de groepen kolommen van een tabel mee, en heeft zo'n tabel op papier minder ruimte opzij.
