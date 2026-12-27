# Een groot getal heeft een van drie maten, en `MatchHeader` blijft op Kop 1

- **Datum:** 25 november 2026
- **Besluit:** een groot getal heeft een van drie maten: kerngetal, groot of klein (#1662).
  Kerngetal (`--hf-key-figure-font-size`) is alleen `KeyFigures`.
  Groot (`--hf-figure-large-font-size`) is het getal van `QuestionCard`, het totaal van `DonutChart` en `MatchPenaltySeries`, de punten en de grote voorspelling in `PredictionList`, de velden en waarden van `ScoreGrid` en de cijfers in `CodeInput`.
  Klein (`--hf-figure-font-size`) zijn de tekens in `MarkRow` en het gemiddelde in `WinnerList` en in het zegel van `Winner`.
  De uitslag in `MatchHeader` blijft op Kop 1.
  In de grote voorspelling van `PredictionList` is alleen de eindstand 700: de ruststand tussen haakjes blijft gewoon van gewicht, zoals in _De rij van PredictionList zet de punten en de voorspelling rechts_.
- **Waarom:** zes maten naast elkaar hadden geen regel.
  Twee tokens bestonden al, en de grootste zichtbare stap is 4 pixels.
  De uitslag is de kop van de pagina.
- **Alternatieven:** twee maten (de cijfers in een rij en het gemiddelde groeien dan van 18 naar 24 pixels); alleen de gewichten gelijktrekken (de zes maten blijven).
- **Later:** sinds 1 december 2026 is een kort kerngetal in een kaart die te smal is kleiner dan het token van het kerngetal (#1832); zie _Een kort kerngetal wordt alleen kleiner in een kaart die te smal is_.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): `WinnerList` is verwijderd, omdat geen pagina het nog gebruikt.
- **Later:** sinds 27 december 2026 heeft de uitslag in `MatchHeader` alleen nog de maat van Kop 1, in de letter van de tekst en niet uitgerekt; zie _Elk groot cijfer staat in de letter van de tekst_ (#2759).
- **Later:** vervangen op 27 december 2026; zie _Grote cijfers hebben twee maten, 24 en 18 pixels_ (#2768).
