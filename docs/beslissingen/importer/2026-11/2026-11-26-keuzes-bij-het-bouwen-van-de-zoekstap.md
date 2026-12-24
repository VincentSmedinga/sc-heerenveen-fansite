# Keuzes bij het bouwen van de zoekstap

- **Datum:** 26 november 2026
- **Besluit:**
  - Een club en seizoen neemt het eerste artikel dat past; de stap vraagt "Naam (voetballer)" alleen als er een club of seizoen overblijft.
  - Mislukt een verzoek, dan schrijft de stap voor die naam niets: geen persoon, geen regel en geen herinnering.
  - Een doorverwijzing die nergens uitkomt en een naam met een teken dat geen titel kan hebben, tellen als "geen artikel".
  - Een jaar of een maand bij `P54` telt als al zijn dagen, en elke uitspraak telt die niet "deprecated" is.
  - Een persoon met dezelfde titel van de Engelse Wikipedia gebruikt de stap niet.
  - Van een databasefout staat alleen de code in het logboek, want de melding kan namen bevatten.
- **Waarom:** een half onderzochte naam zou via de regel van de naam toch gekoppeld worden en nooit meer gezocht.
  Een kapotte doorverwijzing die als mislukt verzoek telt, zou bovenaan blijven staan en de stap elke run stoppen.
- **Alternatieven:** het gevonden deel van een naam al bewaren; elke fout als mislukt verzoek tellen.
