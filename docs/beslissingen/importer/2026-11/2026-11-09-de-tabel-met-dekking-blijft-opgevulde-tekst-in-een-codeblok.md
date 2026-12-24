# De tabel met dekking blijft opgevulde tekst in een codeblok

- **Datum:** 9 november 2026
- **Besluit:** de tabel met dekking per seizoen in `--status` blijft opgevulde tekst, geen Markdown-tabel (#1003).
  `coverageTable` in `apps/importer/src/status.ts` maakt de regels.
  - Elke kolom is zo breed als zijn breedste waarde, de kop meegeteld, en tussen de kolommen staan twee spaties.
    Elke regel van de tabel heeft dus evenveel tekens.
  - Getallen en `klaar/alle` staan rechts, tekst (het seizoen, `best`, `level` en `table`) links.
  - De legenda staat erboven, met één regel per kolom: de kop, opgevuld tot de langste kop, en wat de kolom telt.
- **Waarom:** het log en de samenvatting van de run tonen de tabel allebei met een lettertype met vaste breedte.
  Zo is er één opmaak voor beide, en de workflow `import-old-site.yml` verandert niet.
- **Alternatieven:** een Markdown-tabel, die op GitHub mooier rendert (de workflow moet de tabel dan van de rest van de status scheiden, en het log toont ruwe streepjes).
