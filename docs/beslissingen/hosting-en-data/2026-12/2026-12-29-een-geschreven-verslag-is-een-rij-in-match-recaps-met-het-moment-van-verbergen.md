# Een geschreven verslag is een rij in match_recaps, met het moment van verbergen

- **Datum:** 29 december 2026
- **Besluit:** de vijf delen staan als vijf kolommen in `match_recaps`, met hoogstens één rij per wedstrijd.
  `hidden_at` is leeg zolang het verslag zichtbaar is; de import raakt die kolom niet aan.
- **Waarom:** de kaart toont de delen apart, en een import die alleen de teksten schrijft, laat de keuze van de redactie staan.
  Met een moment in plaats van ja of nee zie je ook wanneer het verslag verborgen is, zoals bij de berichten.
- **Nadeel:** haalt een import een verslag weg en komt het later terug, dan is het weer zichtbaar.
- **Alternatieven:** kolommen bij `matches` (de teksten komen dan mee bij elke lijst van wedstrijden); bij `match_reports` (dat verslag heeft zijn eigen status en beheer).
