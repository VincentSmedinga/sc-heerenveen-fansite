# Mobiele lettergroottes

- **Datum:** 20 oktober 2026
- **Besluit:** kop 1 en kop 2 schalen mee met `clamp()`, van 360 tot 1280 pixels breed.
  Woordmerk, kop 3, kop 4 en nieuwskop springen één keer naar hun mobiele maat, onder 40 em (640 pixels).
  Dat breekpunt is voorlopig.
- **Waarom:** bij de grote koppen is het verschil groot genoeg om geleidelijk te schalen; bij de kleine is het 1 pixel.
- **Alternatieven:** alles met `clamp()`.
- **Later:** zie _Elke tekststijl een stap groter_ en _Kleinere koppen en vaste tekstmaten_.
  De maten zijn een stap groter; de nieuwskop springt op een smal scherm nu naar 19 pixels.
  Voor het woordmerk geldt nu _Het woordmerk is vloeiend en blijft op één regel_ (21 november 2026): het springt niet meer onder 40 em, maar schaalt met `clamp()`.
