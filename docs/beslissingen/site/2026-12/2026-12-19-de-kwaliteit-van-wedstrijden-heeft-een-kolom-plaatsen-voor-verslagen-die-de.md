# De kwaliteit van wedstrijden heeft een kolom Plaatsen voor verslagen die de redactie nog moet nakijken

- **Datum:** 19 december 2026
- **Besluit:** de kwaliteit van wedstrijden heeft een negende kolom Plaatsen (P), met `!` bij een gespeelde wedstrijd met een verslag dat de redactie niet opsloeg en dat van TheStatsAPI komt of een uit het archief van de Fansite afgeleide formatie heeft (#2201).
  Het teken telt mee als gat, leidt naar het verslag en verdwijnt met het opslaan van het verslag.
  Het verslagformulier toont bij een afgeleide formatie een eigen melding "Plaatsen nakijken".
  De regels staan op één plek, `reportPlacesUnknown` en `reportFormationDerived` in `@fansite/db/schema`.
- **Waarom:** in beide gevallen staat er een schatting die alleen de redactie kan bevestigen, en met een eigen kolom zie je per seizoen hoeveel er nog na te kijken is.
  Zonder melding leidt het teken naar een formulier dat niet zegt wat er na te kijken is.
- **Alternatieven:** alleen de verslagen van TheStatsAPI (een veel kortere lijst, maar de afgeleide formaties blijven onzichtbaar); een teken in de kolom Verslag (mengt nakijken met ontbrekende verslagen); een eigen pagina zoals Afwijkende formaties (staat los van het overzicht); ook in de lijst met wedstrijden (deze verslagen zijn van oudere seizoenen); alleen de kolom, zonder melding.
