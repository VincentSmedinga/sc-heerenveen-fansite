# In de tabel met cijfers van de spelers blijft een naam heel en zijn de cellen krapper

- **Datum:** 28 december 2026
- **Besluit:** in `PlayerFiguresTable`, zoals op Speeltijd per speler, breekt een naam niet midden in een woord, ook niet in een gesloten tabel met "Toon meer" (#2794).
  Is het blok smaller dan 20 rem, dan is de ruimte opzij in een cel kleiner, en onder 17 rem 2 pixels.
- **Waarom:** op 320 en 360 pixels braken "Constantinovici", "Vandenbussche" en "Ghoochannejhad" zonder koppelteken.
  Met hele namen en de oude ruimte schoof de tabel opzij.
- **Alternatieven:** een kolom achter "Toon meer" (de cijfers zijn de reden van de tabel); de tabel laten schuiven.
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): een naam blijft heel, en in plaats van de krappere cellen gaan kolommen achter "Toon meer".
