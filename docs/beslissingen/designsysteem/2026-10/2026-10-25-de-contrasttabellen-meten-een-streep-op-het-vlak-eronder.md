# De contrasttabellen meten een streep op het vlak eronder

- **Datum:** 25 oktober 2026
- **Besluit:** een paar in `pairGroups` kan een `under` hebben: het vlak waarop een doorzichtige achtergrond ligt.
  De tabellen in Tokens/Kleur rekenen de streep over dat vlak heen uit (`flatten` in `docs/contrast.ts`) en meten het contrast op de uitkomst.
  Voor de strepen boven de footer is dat de pagina, voor de strepen over de footer de footer.
- **Waarom:** een streep is doorzichtig, en het contrast van een doorzichtige kleur is niet te meten zonder de kleur eronder.
  De menging gebeurt in `flatten` zelf, niet op een canvas: een canvas mengt in 8 bits en verschoof het contrast van secundaire tekst in de footer van 4,53:1 naar 4,50:1, terwijl de marge daar maar 0,03 is.
- **Alternatieven:** de tint met `color-mix()` vooraf in een eigen token mengen met de pagina of de footer (dat zijn extra tokens die alleen de tabel gebruikt); de streep zonder het vlak eronder meten (dat meet niets, want de streep is doorzichtig).
