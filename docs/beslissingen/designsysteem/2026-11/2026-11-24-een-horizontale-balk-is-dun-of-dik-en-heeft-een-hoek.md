# Een horizontale balk is dun of dik en heeft één hoek

- **Datum:** 24 november 2026
- **Besluit:** er zijn twee maten, als tokens in `size.css`: dun (`--hf-size-bar-thin`, 0,75 rem) en dik (`--hf-size-bar-thick`, 1,25 rem), en één hoek (`--hf-radius-bar`, 0,1875 rem) op alle vier de hoeken.
  Dun zijn `Bar`, `OutcomeLine` en de stukken van `MatchScoreBar`; dik zijn `BarList` en `OutcomeBar`.
  De staven van `BarChart` hebben dezelfde hoek aan hun bovenkant.
- **Waarom:** een tabelcel is één regel hoog en heeft een dunne balk nodig, een lijst heeft ruimte voor een dikke.
  Dezelfde hoek laat de balken bij elkaar horen.
- **Later:** zie _`OutcomeBar` wordt `SplitBar`, een balk in delen die zijn getallen kan tonen_ (4 december 2026): `OutcomeBar` heet nu `SplitBar`, en met getallen is hij dikker dan de dikke balk.
- **Alternatieven:** één hoogte voor alles; de hoek per component laten.
- **Later:** zie _Groene, grijze en rode delen van een balk hebben een letter_ (2 januari 2027): `OutcomeLine` en de stukken van `MatchScoreBar` zijn niet meer dun, maar even hoog als de balk met getallen.
- **Later:** zie _De balk Wedstrijdverloop is weer dun, zonder letters en legenda_ (2 januari 2027): de stukken van `MatchScoreBar` zijn weer dun.
  `OutcomeLine` blijft even hoog als de balk met getallen.
