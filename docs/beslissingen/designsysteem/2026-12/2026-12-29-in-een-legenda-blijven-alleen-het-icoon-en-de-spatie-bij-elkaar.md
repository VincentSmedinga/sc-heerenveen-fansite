# In een legenda blijven alleen het icoon en de spatie bij elkaar

- **Datum:** 29 december 2026
- **Besluit:** `tableLegend` houdt het icoon en de spatie die niet afbreekt in één stuk, en zet het woord daarachter als één stuk tekst (#2868).
  Een woord dat niet op de regel past, breekt met een koppelteken (`hyphens: auto`).
- **Waarom:** met de eerste vier letters in een eigen element brak "doelpunten" bij 320 pixels met tekst op 200% als "doelpu" / "nten", zonder koppelteken.
  Met het hele woord in één stuk breekt Chromium als "doel-" / "punten".
- **Nadeel:** op een regel die niet veel breder is dan het icoon, kan het icoon alleen komen te staan.
- **Alternatieven:** een zacht koppelteken na de vier letters, maar dat klopt alleen voor woorden die daar een lettergreep eindigen; het breekpunt per kolom vastleggen, wat elk nieuw woord een eigen regel kost.
