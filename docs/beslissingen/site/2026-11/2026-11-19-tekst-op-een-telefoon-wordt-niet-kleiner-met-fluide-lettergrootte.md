# Tekst op een telefoon wordt niet kleiner met fluïde lettergrootte

- **Datum:** 19 november 2026
- **Besluit:** lopende tekst blijft op elke breedte even groot.
  Alleen de koppen 1 tot 3 en het menu schalen mee (`tokens/typography.css`).
- **Waarom:** een telefoon wordt dichtbij gehouden en 16 px leest daar prima.
  Kleinere tekst botst met de regel dat geen tekst kleiner is dan lopende tekst, en met de lettergrootte die de bezoeker zelf instelt.
  Het wint weinig: 10% kleiner is ongeveer 10% meer breedte, minder dan één kolom minder.
  Het echte probleem is de breedte van de tabel.
- **Alternatieven:** fluïde lettergrootte voor lopende tekst; de lettergrootte alleen in tabellen verkleinen (zelfde bezwaar).
