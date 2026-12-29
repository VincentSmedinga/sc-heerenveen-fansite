# De spellen onder Fans hebben een beschrijving buiten de lijst van pagina's

- **Datum:** 29 december 2026
- **Besluit:** Foarsizzing, Útblinker en Fjouwer krijgen hun beschrijving en deelgegevens van `gameMetadata` in `src/metadata.ts`.
  Ze staan niet in de lijst van `src/pages.ts` en blijven `noindex` (#2898).
- **Waarom:** die lijst bevat de pagina's die een zoekmachine mag vinden, en de sitemap volgt haar.
  Een gedeelde link toont nu wel tekst en het schild.
- **Alternatieven:** de spellen in de lijst zetten en in de sitemap overslaan, maar dan krijgt de lijst een uitzondering voor pagina's die niet gevonden mogen worden.
