# De rijen van een InputTable worden nooit breder dan de tabel

- **Datum:** 8 december 2026
- **Besluit:** de rijen van een `InputTable` en de kolom met velden in een rij mogen smaller worden dan de eigen breedte van een veld (`minmax(0, 1fr)`) (#2016).
  Een keuzelijst wordt dan smaller dan haar langste keuze, en de pagina schuift niet opzij.
- **Waarom:** in het formulier van een verslag maakte de lijst Speler de pagina bij tekst op 200% in 360 pixels 411 pixels breed.
  Een `1fr` telt de kleinste breedte van wat erin staat mee, en een keuzelijst is minstens zo breed als haar langste keuze.
- **Alternatieven:** een kleinere minimumbreedte op de keuzelijst zelf (dat hielp niet: de rij rekende nog met de lijst); de lijst van Speler korter maken.
