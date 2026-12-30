# De lijst met tegenstanders krijgt de brede kolom

- **Datum:** 1 december 2026
- **Besluit:** `/tegenstanders` gebruikt de verdeling `side` van het paginaraster in plaats van `equal` (#1840).
  De pagina van een club houdt `equal`.
- **Waarom:** de lijst is de hoofdinhoud en heeft zeven kolommen.
  De kaarten ernaast passen ook in een smallere kolom.
- **Nadeel:** op 832 en 900 pixels breed is de tweede kolom smaller dan 24 rem.
  De schakelaar met vijf keuzes krijgt daar kleinere letters.
- **Alternatieven:**
  - `narrow-side`, met een zijkolom van 16 rem.
    De woorden van de schakelaar breken dan midden in het woord af.
    "RBC Roosendaal" loopt over vier regels, en de tabel "Laatste overwinning" scrolt zijwaarts.
  - `side` ook op de pagina van een club.
    De hoofdkolom is daar een lijst met wedstrijden zonder kolommen, die weinig wint bij meer breedte.
    Op 1280 pixels zou "Onze uitslagen tegen …" van zes naar drie kolommen gaan.
    De zijkolom, al veel langer dan de hoofdkolom, zou nog langer worden.
  - Een nieuwe verdeling in het designsysteem.
    De bestaande `side` is genoeg.
- **Later:** sinds 25 december 2026 heet de kaart "Laatste zege", met het anker `laatste-zege` (#2590).
- **Later:** zie _Op een middelbreed scherm staan twee kolommen in gelijke helften_ (30 december 2026, #2937):
  de brede kolom begint bij 66 rem; van 52 tot 66 rem zijn de twee kolommen even breed.
