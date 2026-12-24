# De ScoreGrid is een raster van velden voor één cijfer, en de Tag krijgt drie tonen voor de toestand van een spel

- **Datum:** 21 november 2026
- **Besluit:** een score tikt een supporter in een `ScoreGrid` (#1499): een raster van grote velden voor één cijfer, met de clubnamen als kolomkop en Ruststand en Eindstand als rij.
  Een voorspelling is geen keuzelijst.
  - Het raster is één `fieldset` met een legende die de pagina meegeeft, en vier kolommen (het label, thuis, een streepje en uit) en drie rijen.
    De clubnamen staan in de volgorde thuis-uit.
    Het blijft op een telefoon vier kolommen: een lange clubnaam breekt over twee regels in plaats van de velden uit het beeld te duwen.
  - Elk veld is een gewoon tekstveld voor één cijfer (`maxlength="1"`, `pattern="[0-9]"`, `inputmode="numeric"`), dus zonder JavaScript werkt het in een gewoon formulier, en een leeg veld wordt leeg verstuurd, nooit als 0.
    De naam van een veld komt via `aria-labelledby` uit de zichtbare labels van zijn rij en kolom, niet uit een tweede tekst.
    De volgorde bij het tabben is rij na rij, thuis voor uit.
  - Een fout per veld en een fout voor het hele raster staan in tekst boven het raster, met "Fout:" voor een schermlezer.
    Een veld met een fout krijgt het foutuiterlijk van de andere velden, via `aria-invalid`.
  - `readOnly` toont dezelfde vier cijfers met dezelfde labels zonder velden; een ontbrekend cijfer is een streepje, geen 0.
  - Een kaart, een pagina of een formulier houdt de waarden zelf bij: `defaultValues` laat de browser ze houden, `values` met `onValueChange` de pagina.
- **Besluit:** de Tag krijgt de tonen `open` (groen), `todo` (amber) en `closed` (grijs), naast `attention`, `highlight` en `neutral`.
  - De tekst zegt altijd zelf wat er speelt ("Open tot za 16.45", "Nog te doen", "Gesloten"): de tint voegt alleen kleur toe.
  - Elke toon is een lichte vulling met tekst en een rand in dezelfde kleur, uit zes nieuwe rollen: `--hf-colour-background-tag-*` en `--hf-colour-text-tag-*`.
    Voor het amber kwamen vier stappen bij de gele schaal (100, 200, 800 en 900).
    Elke tekst haalt 4,5:1 tegen zijn vulling in licht en donker, en een test controleert dat.
- **Waarom:** vier cijfers invullen gaat sneller dan vier keuzelijsten openen, de rij en de kolom maken de naam van elk veld duidelijk, en het raster past ook op een telefoon.
  Een spel heeft een toestand die een bezoeker in één oogopslag wil zien, en kleur alleen is niet genoeg.
- **Alternatieven:** twee keer twee keuzelijsten van 0 tot 9, zoals op de oude Fansite; een eigen onderdeel voor de toestand van een spel; alleen tekst zonder tint.
- **Later:** (26 november 2026, #1686) met weinig ruimte, zoals bij tekst op 200% op een telefoon, zijn het geen vier kolommen meer (zie _ScoreGrid zet bij weinig ruimte het label boven de velden_).
- **Later:** zie _De Tags van de spellen van Fans schrijven de tijd met een dubbele punt_ in `site/` (16 december 2026, #2169): de Tag zegt "Open tot za 16:45".
  De drie tonen blijven.
- **Later:** zie _De spellen van Fans schrijven de hele weekdag bij de deadline_ in `site/` (16 december 2026, #2170): binnen zes dagen zegt de Tag "Open tot zaterdag 16:45".

- **Datum:** 21 november 2026
- **Besluit:** de `ScoreGrid` krijgt een prop `ids`, de `id` van elk veld (#1447).
  Een veld zonder `id` heeft er geen.
- **Waarom:** de ErrorSummary van een formulier linkt naar het veld met een fout, en zonder `id` kan de link de focus niet op het veld zetten.
  De pagina geeft de `id`'s, want twee rasters op één pagina mogen niet dezelfde hebben.
- **Alternatieven:** een vaste `id` per veld uit de naam (twee rasters botsen); de `id` van `useId` (de samenvatting kent hem niet).
- **Later:** "Fout:" is zichtbaar voor iedereen (19 december 2026, _Een fout heeft het zichtbare woord "Fout:" als tweede teken_).
