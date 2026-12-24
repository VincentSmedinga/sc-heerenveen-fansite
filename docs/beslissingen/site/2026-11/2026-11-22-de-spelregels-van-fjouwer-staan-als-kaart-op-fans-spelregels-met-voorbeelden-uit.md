# De spelregels van Fjouwer staan als kaart op `/fans/spelregels`, met voorbeelden uit de code van de telling

- **Datum:** 22 november 2026
- **Besluit:** `/fans/spelregels` heeft een kaart Fjouwer (`FjouwerRulesCard`, anker `fjouwer`, met het watermerk van het spel) na Uitblinker en voor Account.
  De kaart en zijn link in de balk "Op deze pagina" staan er alleen als `FANS_VIER` aan staat.
  De kaart "Punten" op `/fans/fjouwer` linkt ernaar met "Spelregels" (`fjouwerRulesAddress`).
  De tabel met punten leest uit dezelfde `scoringRows` als die kaart, en dus uit `fantasyScoring`.
  De voorbeelden staan in `packages/shared/src/fantasy-examples.ts`: een hele wedstrijd van vier spelers die samen 40 punten halen, drie kaarten, en vier gevallen van minuten en tegendoelpunten.
  De pagina rekent de punten van elk voorbeeld uit met `fantasyPoints`, en de tests van de telling lezen hetzelfde bestand en eisen dat elk voorbeeld op zijn eigen getal uitkomt.
- **Waarom:** een regel of een voorbeeld op de pagina kan zo niet ouder worden dan de telling.
  Een voorbeeld dat in een test staat en niet op de pagina, of andersom, loopt vroeg of laat uiteen.
- **Alternatieven:** de voorbeelden in de testbestanden laten en de pagina met de hand overtypen (loopt uiteen); een eigen pagina per spel (meer plekken om bij te houden).
- **Let op:** de kaart linkt naar de stand (#1473), en de pagina van de stand linkt terug met "Spelregels".
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de kaart en zijn link staan er altijd.
- **Later:** zie _Elk spel heeft een eigen pagina met spelregels, zonder overzichtspagina_ (21 december 2026, #2268): de regels van Fjouwer staan op `/fans/fjouwer/spelregels`, de punten en de voorbeelden in kaarten in de zijkolom.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
