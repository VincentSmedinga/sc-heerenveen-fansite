# De kaart toont alleen wat we kennen, en zegt hoeveel dat is

- **Datum:** 14 november 2026
- **Besluit:** Spelers en Landen staan op de kaart zolang de selectie bekend is; de regels met leeftijd alleen bij minstens drie kwart van de spelers met een leeftijd.
  Mist er iets, dan staat er "Op basis van X van de Y spelers." (#1261).
  De kaart staat in de zijkolom van `/spelers`, boven "Cijfers van dit seizoen", als zachte kaart (`SquadSummaryCard`).
  De cijfers worden op de server uitgerekend (`getSquadSummary`): de geboortedatum verlaat die functie niet, alleen het gemiddelde, de jongste en de oudste gaan naar de kaart.
- **Waarom:** de kaart blijft eerlijk over gaten, zoals de kaarten op de cijferpagina's.
  Op de acceptatiekopie (10 november 2026) hebben 23 van de 28 spelers van het lopende seizoen een geboortedatum op de dag en 28 van de 28 een land.
- **Alternatieven:** de kaart alleen tonen als alles bekend is (dan mist hij nu de leeftijd); een gemiddelde van de spelers die we kennen zonder zin (misleidend).
- **Later:** deze kaart komt bij "`/spelers` toont alleen de selectie: de kaart Selectie en de bronvermelding" in _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_: de zijkolom heeft nu ook deze kaart, boven "Cijfers van dit seizoen".
- **Later:** sinds 25 november 2026 heet de kaart "In het kort" en staat ze wit in de brede kolom boven de selectie (zie _Spelers toont de Uitblinker van het seizoen bovenaan de zijkolom, en "In het kort" boven de selectie_, #1647).
- **Later:** sinds 26 november 2026 staan op de kaart ook de aantallen per positie, alleen bij een selectie die `bijna` of `compleet` is (zie _De aantallen per positie staan in "In het kort"_, #788).
- **Later:** sinds 30 november 2026 staat er voor de leeftijd en voor het land elk een eigen zin, zoals "Van 5 van de 28 spelers kennen we de leeftijd niet." (#1768).
  Zie _Een regel over ontbrekende gegevens zegt in een zin wat we missen_ in `redactie/`.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
