# De foutmelding is tekst, met een dikkere rand in de kleur van fouten

- **Datum:** 23 oktober 2026
- **Besluit:** een foutmelding bij een veld staat in tekst, in gewicht 500 en in `--hf-colour-text-accent`, en begint voor een schermlezer met "Fout:" (verborgen met `hf-visually-hidden`).
  Een veld met een fout heeft een dikkere rand in dezelfde kleur.
  We maken geen apart kleurtoken voor fouten.
- **Waarom:** kleur is nooit het enige teken (1.4.1), en de tekst zegt wat er mis is en hoe het wel moet (3.3.1, 3.3.3).
  Het accentrood haalt in licht en donker 6,3:1 tot 9,1:1 tegen de pagina en tegen een vlak, dus ruim genoeg voor tekst en voor de rand (3:1).
  Een nieuw token voor een kleur die al bestaat, geeft twee plekken om bij te houden.
- **Alternatieven:** een eigen token `--hf-colour-text-error`.
  Dat kan als fouten ooit een andere kleur dan het accent moeten krijgen.
- **Later:** "Fout:" is zichtbaar voor iedereen (19 december 2026, _Een fout heeft het zichtbare woord "Fout:" als tweede teken_).
