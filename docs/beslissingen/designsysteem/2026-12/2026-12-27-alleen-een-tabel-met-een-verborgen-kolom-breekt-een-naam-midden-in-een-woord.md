# Alleen een tabel met een verborgen kolom breekt een naam midden in een woord

- **Datum:** 27 december 2026
- **Besluit:** een dichte `DataTable.More` breekt woorden in de eerste kolom alleen midden in het woord als de tabel een kolom heeft die achter "Toon meer" kan gaan (#2721).
  Een tabel waarin alle kolommen altijd staan, zoals Hoe de wedstrijden verlopen, houdt haar woorden heel en schuift.
- **Waarom:** op 320 pixels met 200% tekst stonden er koppen als "Voo" met een r eronder.
  Die tabel schoof daar toch al opzij.
- **Alternatieven:** koppeltekens in de koppen (een browser die de taal niet kent, breekt dan nog zonder streepje); een eigen uitzondering voor die ene kaart.
