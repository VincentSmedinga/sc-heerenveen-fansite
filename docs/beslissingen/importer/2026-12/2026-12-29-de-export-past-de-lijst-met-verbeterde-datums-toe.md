# De export past de lijst met verbeterde datums toe

- **Datum:** 29 december 2026
- **Besluit:** `pnpm export:old-site` geeft een wedstrijd de datum uit `old-site-date-corrections.ts`, op de plaats van de oude datum (#2893).
- **Waarom:** de bestanden in `data/oude-fansite/` zijn goed, en een volgende export mag ze niet terugzetten.
- **Gevolg:** een regel van die lijst kan niet weg na de run op productie: de export heeft hem nodig.
- **Alternatieven:** de datums na elke export met de hand terugzetten.
