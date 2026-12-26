# Een `BarChart` kan haar paren dicht op elkaar zetten, zodat de getallen op een telefoon passen

- **Datum:** 26 december 2026
- **Besluit:** `BarChart` heeft `tight`: tussen twee staven en tussen twee plekken blijft bijna niets over, en de getallen erboven staan er vanaf een grafiek van 15rem (#2616).
  Het is bedoeld voor hoogstens zes plekken en getallen van hoogstens drie tekens, zoals de kwartieren.
- **Waarom:** zonder dit verbergt de grafiek de getallen boven zes paren op een telefoon, omdat ze bij de eigen berekening pas vanaf 32rem passen.
  Onder 17rem zijn die getallen iets kleiner, zodat twee getallen van drie cijfers ook met ruimere letterafstand (WCAG 1.4.12) los van elkaar staan.
  Met grote tekst is de grafiek smaller dan 15rem en blijven de getallen weg; de tabellen geven ze.
- **Alternatieven:** de getallen op een telefoon weglaten; kleinere getallen; de berekening voor alle grafieken veranderen.
