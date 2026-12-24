# Kwaliteit van personen zet de tabel naast de andere lijsten

- **Datum:** 23 december 2026
- **Besluit:** `/beheer/spelers/kwaliteit/personen` toont op een breed scherm twee even brede kolommen: de tabel "Per letter" en de kaart "Andere lijsten" (#2415).
  Op een telefoon, voor het toetsenbord en voor een schermlezer komt "Andere lijsten" eerst.
  - **Aantallen:** elke lijst zegt wat er wacht, met dezelfde functie als de lijst zelf.
    Het kost een vast aantal queries, na elkaar (zie #2406).
  - **Namen:** de groepen van "Personen die op elkaar lijken" en "Profielen met dezelfde naam" tellen samen, en groepen met een persoon gemeen tellen één keer.
  - **Niet beschikbaar:** krijgt een eigen pagina, `/beheer/spelers/kwaliteit/niet-beschikbaar`, 38rem breed, met korte zachte knoppen "Nog steeds niet" en "Weghalen" naast de persoon.
- **Waarom:** de tabel en de andere lijsten zijn allebei meteen te zien, en je ziet waar werk is zonder elke lijst te openen.
  Weghalen zet alleen het gat terug, dus het is niet gevaarlijk.
  Eén naam in beide lijsten is één ding om na te kijken.
- **Alternatieven:** vijf tegels boven de tabel; één smalle kolom met de lijsten onderaan; de kaart "Niet beschikbaar" op deze pagina houden; geen aantallen, of alleen de goedkope; een rode knop "Weghalen"; de twee namenaantallen optellen.
