# Een deelafbeelding tekent alleen tekens die het eigen lettertype heeft

- **Datum:** 29 december 2026
- **Besluit:** voor het tekenen laten we elk teken weg dat onze lettertypebestanden niet hebben, en emoji ook.
  Een letter met een onbekend accent verliest alleen het accent.
  De tekst bij de afbeelding houdt de naam zoals hij is.
- **Waarom:** `next/og` haalt zo'n teken bij Google Fonts op en een emoji bij een CDN, en heeft geen instelling om dat uit te zetten.
  We doen geen verzoek naar een ander domein.
- **Nadeel:** een naam in een ander schrift dan het Latijnse staat niet op de afbeelding.
- **Alternatieven:** `satori` en `resvg` zelf aanroepen (twee dependencies erbij); `fetch` tijdens het tekenen blokkeren (raakt de hele server).
