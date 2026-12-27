# Records staan met een groot getal in een `RecordList`

- **Datum:** 23 december 2026
- **Besluit:** een nieuw patroon `RecordList` toont bij elk record de naam, links het getal in de letter van `KeyFigures` met het woord eronder, en rechts één regel per naam.
  Het is een `dl`, met een lijn tussen twee records en geen lijn boven het eerste.
  In een lijst smaller dan 16 rem staat het getal boven de namen, met het woord ernaast.
  Een getal dat een schermlezer anders moet lezen, zoals `1’`, krijgt die woorden mee.
- **Waarom:** de oude lijst met een `DescriptionList` en tekstregels was moeilijk te scannen.
  Het patroon hoort in het designsysteem, omdat het de letter voor koppen gebruikt.
- **Alternatieven:** opmaak in de site; een tegel per record; de naam links en het getal rechts op één regel; `KeyFigures` zelf (dat zijn losse kaarten op een pagina).
- **Later:** sinds 27 december 2026 staat het getal, net als in `KeyFigures`, in de letter van de tekst; zie _Elk groot cijfer staat in de letter van de tekst_ (#2759).
- **Later:** zie _Een lijst in onderdelen toont de naam in kleine kapitalen onder een lijn_ (27 december 2026, #2760): `RecordList` is vervangen door `DescriptionList.Record`, met het cijfer van 24 pixels boven de houders.
