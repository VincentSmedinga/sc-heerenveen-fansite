# De Sportcast komt als podcast uit de YouTube Data API

- **Datum:** 17 november 2026
- **Besluit:** de Sportcast van Omrop Fryslân is een bron van het soort podcast, gelezen met de YouTube Data API en een sleutel, en niet met de podcastfeed of de feed van YouTube (#18).
  De feed van de bron in het register is het adres van `playlistItems.list` voor de afspeellijst "Sportcast", zonder sleutel.
  De lezer staat in `apps/importer/src/read-youtube.ts` en `fetch-youtube.ts`, gebruikt `fetch` van de fetcher en heeft geen nieuwe dependency nodig.
- **Waarom:** de podcastfeed is volgens `robots.txt` voor ons gesloten, en de feed zonder sleutel van YouTube ook (`Disallow`, en zonder duur).
  Een uitzondering op onze eigen regel willen we niet.
  `googleapis.com` heeft geen `robots.txt`, dus de API mag, kost een paar punten per dag en geeft de duur erbij.
- **Alternatieven:** de Atom-feed van YouTube (geblokkeerd, geen duur); de pagina's van YouTube aftasten (komt niet in aanmerking).
