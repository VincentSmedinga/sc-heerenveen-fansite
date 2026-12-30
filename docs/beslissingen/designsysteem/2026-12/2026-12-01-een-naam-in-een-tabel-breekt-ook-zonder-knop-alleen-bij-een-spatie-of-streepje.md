# Een naam in een tabel breekt ook zonder knop alleen bij een spatie of streepje

- **Datum:** 1 december 2026
- **Besluit:** staan alle kolommen van een tabel er, dan breekt een naam in de eerste kolom alleen bij een spatie of een streepje, ook zonder knop (#1850).
  Past de tabel niet, dan schuift ze in haar eigen vlak.
  Een woord dat breder is dan dat vlak, breekt nog.
  - **Een naam** is elke rijkop in `DataTable.More`, met de kop van die kolom, en elke rijkop van een tabel met balk (`hf-bar-table`).
    In een andere tabel is het een rijkop met een link of met de naam van een speler of een land.
  - **Zoals eerst** breken de namen af met kolommen achter de knop, op de afbeelding van een kaart en in de kleine tabellen van `DataTable.Group`.
    Dat geldt ook voor een rijkop met alleen tekst in een tabel zonder "Toon meer".
- **Waarom:** in Safari brak "Europa League" als "Europa Lea-gue" in een brede kaart, en op een telefoon braken achternamen middenin.
  Onderdelen zoals "Doelpuntengemiddelde" zijn geen namen.
  Blijven die heel, dan valt op 320 pixels een kolom van Thuis en uit en van de spelregels uit beeld.
- **Nadeel:** een naam die alleen tekst is in een tabel zonder "Toon meer", breekt op een smal scherm nog middenin.
  Op een breed scherm schuift een tabel die eerst een naam brak, zoals die van de toeschouwers tegen een club.
- **Alternatieven:** elke rijkop heel houden (zie _Waarom_); zachte koppeltekens in lange onderdelen in de site (elke nieuwe lange kop vraagt er dan een); alleen de tabellen met "Toon meer" en de spelerstabellen aanpassen (namen in andere tabellen, zoals bij de cijfers van de fans, breken dan nog).
- **Later:** sinds 6 december 2026 breekt een naam ook daar, waar hij zoals eerst afbreekt, zonder koppelteken; zie _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960).
  Andere rijkoppen houden hun koppeltekens.
- **Later:** sinds 14 december 2026 breekt een naam op de afbeelding van een kaart met een uitgeklapte tabel niet meer middenin (#1852).
  Zie _De afbeelding van een kaart met een uitgeklapte tabel wordt zo breed als de tabel nodig heeft_.
- **Later:** sinds 16 december 2026 geldt dat voor de afbeelding van elke kaart met een tabel (#2167); zie _Op de afbeelding van een kaart breekt geen naam middenin_.
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): in een groep zonder `rowLength` staat elke tabel in een vlak dat schuift, en daar breekt een naam niet meer af.
