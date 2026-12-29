# Wat een wedstrijd mist, bepaalt één functie, voor de lijst, de startpagina en de kaart Aan de beurt

- **Datum:** 7 december 2026
- **Besluit:** `lacksOf` in `apps/site/src/beheer/match-lacks.ts` geeft per wedstrijd wat ontbreekt, in een vaste volgorde: uitslag, verslag, verslag nakijken, ruststand, toeschouwers, Wikipedia wacht en Wikipedia wijkt af (#1991).
  De groep Te doen en de tags van de lijst, de regel "wedstrijden waar nog iets ontbreekt" op de startpagina (`countMatchesToComplete`) en later de kaart Aan de beurt gebruiken die functie allemaal.
  `countMatchesWithoutResult` is erin opgegaan.
- **Waarom:** zo zeggen ze nooit iets anders over dezelfde wedstrijd.
- **Alternatieven:** elk scherm telt zelf, zoals `countMatchesWithoutResult` naast de lijst deed.
- **Later:** zie _De kaart Aan de beurt kiest één wedstrijd, en de startpagina toont dezelfde stap als eerste regel_ (7 december 2026): `countMatchesToComplete` is opgegaan in `readStartWork` in `apps/site/src/beheer/up-next.ts`, dat ook de kaart Aan de beurt kiest, met dezelfde `lacksOf`.
- **Later:** een verschil uit het archief van de Fansite heet sinds 29 december 2026 "Verschil wacht" en niet "Wikipedia wijkt af" (issue 2856).
