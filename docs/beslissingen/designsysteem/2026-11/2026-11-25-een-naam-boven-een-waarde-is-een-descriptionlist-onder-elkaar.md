# Een naam boven een waarde is een `DescriptionList` onder elkaar

- **Datum:** 25 november 2026
- **Besluit:** een naam boven een waarde is overal een `DescriptionList` met `stacked`, met een waarde in de maat en het gewicht van gewone tekst op "Records" bij de spelers aller tijden, "Bijzondere doelpunten" en de kaart met strafschoppen.
  Die waarde staat in een `Text`.
  `DescriptionList.Item` krijgt de eigenschap `empty` voor een waarde als "Nog geen", die dan grijs is.
  `ShortFact` verliest die eigenschap en blijft voor een regel zonder naam, zoals op de kaart Selectie.
- **Waarom:** twee opbouwen deden hetzelfde.
  Een `dl` koppelt naam en waarde ook voor een schermlezer, en de kaarten gaan zo op "Uitersten" lijken.
- **Alternatieven:** de waarde zwaar houden; de kleine maat van de wedstrijdkop gebruiken; de nagebouwde lijst houden; "Nog geen" grijs maken met een nieuwe variant van `Text` (breder dan nodig).
- **Later:** zie _De naam in een beschrijvingslijst heeft gewicht 500_, _De naam in een lijst zegt alleen waar het antwoord over gaat_ en _Korte paren staan ook op een telefoon naast elkaar_: de kaart Strafschoppen zet haar twee paren naast elkaar.
  De waarde blijft in de maat en het gewicht van gewone tekst.
- **Later:** zie _Records staan met een groot getal in een `RecordList`_ (23 december 2026): "Records" bij de spelers is nu een `RecordList` en geen `DescriptionList`.
- **Later:** zie _Een lijst in onderdelen toont de naam in kleine kapitalen onder een lijn_ (27 december 2026, #2760): "Records" bij de spelers is weer een `DescriptionList`, en elke `stacked` lijst zonder `aligned` heeft de naam in kleine kapitalen.
