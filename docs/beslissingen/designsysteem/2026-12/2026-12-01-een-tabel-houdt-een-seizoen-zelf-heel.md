# Een tabel houdt een seizoen zelf heel

- **Datum:** 1 december 2026
- **Besluit:** `DataTable` zet elk seizoen, zoals "2025/26", in een tekst van een rijkop of cel op één regel (#1821).
  - Dat geldt ook voor de tweede regel van een rijkop, de woorden erachter en de regel van een opgevouwen kolom.
    De woorden eromheen breken af zoals eerst.
  - Een cel of rijkop met een eigen element, zoals een `Link` die de pagina zelf maakt, zet daar zelf de klasse `hf-data-table-whole` op.
  - Past de tabel dan niet, dan schuift ze in haar eigen vlak.
- **Waarom:** sinds de ruimere cellen (#1782) brak "2025/26" in twee kaarten als "2025/2" en "6".
  In de tabel geldt het voor elke pagina, ook voor een tabel die later komt.
- **Alternatieven:** de klasse per pagina zetten, zoals Seizoen voor seizoen deed (een nieuwe tabel vergeet hem); de hele rijkop op één regel zetten (dan blijven ook "(nu)" en het rugnummer op die regel); de rijkoppen niet meer overal laten afbreken (dan maken lange namen en paden de pagina breder).
