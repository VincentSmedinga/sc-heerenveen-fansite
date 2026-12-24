# De sjablonen kennen `Strong` en `Emphasis`

- **Datum:** 25 oktober 2026
- **Besluit:** het designsysteem heeft de componenten `Strong` en `Emphasis`, voor een `strong` en een `em` in een tekst.
  Ze hebben geen eigen klasse: de stijl komt van de elementen zelf, zoals bij `Time`.
- **Waarom:** de sjablonen van de site bevatten geen HTML (zie _Sjablonen bevatten geen HTML, alleen componenten uit het designsysteem_), en de opmaak van een artikel heeft vet en cursief nodig.
- **Alternatieven:** de regel van ESLint voor één bestand uitzetten (dat maakt van een regel zonder uitzonderingen er een met); vet en cursief met `Text` maken (`Text` zet het gewicht van de tekst en maakt vet dus weg).
