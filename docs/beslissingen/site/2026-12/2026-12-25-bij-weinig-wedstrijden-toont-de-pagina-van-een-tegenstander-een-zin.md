# Bij weinig wedstrijden toont de pagina van een tegenstander een zin in plaats van een vorm

- **Datum:** 25 december 2026
- **Besluit:** de kaarten op de pagina van een tegenstander volgen de ondergrens van _Gegevens tonen_ (#2607).
  Geteld worden de gespeelde wedstrijden met een uitslag in de gekozen competitie, dus de grens volgt de schakelaar.
  - **Minder dan vier wedstrijden:** "Onze uitslagen tegen …" heeft één zin met de uitslagen en de doelpunten en de regel waarop de kaart rust, zonder tabel, records, knop "Toon meer" en afbeeldingsknop.
    "Uitslagen geteld" is er niet, ook niet in de balk "Op deze pagina:".
  - **Vier tot en met zeven wedstrijden:** "Uitslagen geteld" heeft de lijsten met uitslagen zonder de twee ringen en zonder de blokjes die de sleutel van een ring zijn.
    De doelpunten staan er als zin, en de tabel met competities staat er alleen bij twee of meer competities.
  - **Vanaf acht wedstrijden** verandert er niets aan die twee kaarten.
  - De grenzen staan in `figuresMinimum` en `ringMinimum` in `src/opponents.ts`.
- **Waarom:** van de 112 clubs met een gespeelde wedstrijd troffen we er 77 hoogstens drie keer.
  Bij één tot drie wedstrijden zegt een ring, een grafiek of een tabel niets.
  De ring vraagt acht waarden, en de lijst met uitslagen leest ook met minder.
- **Alternatieven:** de kaarten zoals ze waren; een grens van tien; "Uitslagen geteld" bij vier tot en met zeven weglaten.
- **Later:** zie _Vanaf vier ontmoetingen heeft een tegenstander dezelfde kaart Uitslagen geteld_ (26 december 2026): vier tot en met zeven wedstrijden hebben geen eigen vorm meer.
