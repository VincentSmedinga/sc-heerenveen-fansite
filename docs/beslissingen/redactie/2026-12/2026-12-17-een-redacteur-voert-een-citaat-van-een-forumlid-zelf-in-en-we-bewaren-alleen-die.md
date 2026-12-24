# Een redacteur voert een citaat van een forumlid zelf in, en we bewaren alleen die tekst

- **Datum:** 17 december 2026
- **Besluit:** een redacteur plakt een citaat van een forumlid zelf in bij een wedstrijd (#2187), op het scherm `/beheer/wedstrijden/<nummer>/citaten`.
  We bewaren alleen wat de redacteur invoert: de tekst, de schermnaam van het lid en het adres van het bericht op `https://forum.heerenveen.org/`.
  Er is geen lezer die berichten van het forum overneemt, en geen lijst waaruit de redacteur kiest.
  De tekst staat er zoals hij is geschreven, en een weggelaten stuk staat als […].
  Een citaat bewerken kan niet: een redacteur haalt het weg en voegt het opnieuw toe.
  Het scherm zegt boven aan dat de redactie pas citaten invoert zodra de forumregels zeggen dat berichten op de site mogen worden geciteerd.
  Het toont de schermnaam als gewone tekst, zonder avatar en zonder link naar een profiel; alleen het bericht heeft een link.
- **Waarom:** we lezen geen berichten van leden in bulk en bewaren geen tekst die niemand koos.
  Een schermnaam is een persoonsgegeven.
  Wat er in de database staat, is dus wat een redacteur bewust koos, en een redacteur haalt het ook weer weg.
  De kopie van acceptatie op een eigen computer krijgt de tabel leeg (`structure` in het exportplan), want daar horen geen namen van leden in.
- **Alternatieven:** een lezer die alle berichten bewaart, waaruit een redacteur kiest (we bewaren dan tekst die niemand koos).
  De schermnaam weglaten (een citaat zonder naam is niet te herleiden naar het bericht).
