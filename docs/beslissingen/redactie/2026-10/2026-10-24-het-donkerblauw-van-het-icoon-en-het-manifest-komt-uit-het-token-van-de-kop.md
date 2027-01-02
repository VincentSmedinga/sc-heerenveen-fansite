# Het donkerblauw van het icoon en het manifest komt uit het token van de kop

- **Datum:** 24 oktober 2026
- **Besluit:** het vlak van de iconen, `theme_color` en `background_color` van het manifest zijn de lichte waarde van `--hf-colour-background-header`.
  De `theme-color` van de pagina volgt de kop in licht en in donker: `blue-900` en `blue-800`.
  Een test controleert dat het manifest en de PNG's op het vlak dezelfde waarde hebben als het token.
- **Waarom:** een manifest en een PNG kennen geen CSS-variabelen, en een tweede kopie van de kleur loopt vroeg of laat uit de pas met de kop.
  Het manifest heeft één `theme_color`, dus daar staat de waarde van de kop in licht; een telefoon met een donker thema kleurt zijn balk met de `theme-color` van de pagina.
- **Alternatieven:** de kleur overnemen in het manifest en in het script, met een test die ze vergelijkt; dat zijn drie kopieën.
  Of de CSS als tekst in de code zetten, zoals `CHANGELOG.md`: Turbopack geeft dat voor CSS-bestanden een foutmelding.
- **Hoe:** `next.config.ts` leest `colour.css` bij de bouw (`src/header-colour.ts` zoekt de rol en de twee schalen) en zet de twee kleuren in de code met `env`, want de server heeft dat bestand niet.
  Het script voor de iconen en `vitest.config.ts` lezen hetzelfde bestand op dezelfde manier.
- **Later:** op acceptatie is de kop voor wie is ingelogd rood, en de `theme-color` dan ook.
  Het icoon en het manifest blijven donkerblauw; zie _Een rode kop voor wie op acceptatie is ingelogd_.
