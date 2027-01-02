# De zijkolom van de pagina van een speler

- **Datum:** 11 november 2026
- **Besluit:** de pagina van een speler heeft een zijkolom, "Meer cijfers over deze speler", met kaarten op de blauwe ondergrond van het ontwerp, en onderaan de bronvermelding.
  Een kaart zonder inhoud valt weg (#1086).
  - **Doelpunten per competitie** (een doelman: wedstrijden per competitie, uit de opstellingen), **Vaakst raak tegen** (hoogstens vier clubs met minstens twee doelpunten, elk een link naar de club), **Meer cijfers** (zijn eerste doelpunt voor ons, wie hem het vaakst een assist gaf met minstens twee, en zijn Europese wedstrijden) en **Tegen ons**.
  - **Wie hem het vaakst bediende:** staan er twee bovenaan met evenveel assists, dan noemen we niemand, want "het vaakst" is dan niet waar.
  - **Europese wedstrijden** komen uit de opstellingen.
    Hebben niet alle seizoenen opstellingen, dan zegt de regel dat erbij.
    De Champions League telt de voorrondes ervan mee.
  - **Tegen ons:** de zin zegt "voor hij hier kwam" als alle doelpunten in een seizoen voor zijn eerste bij ons vielen, "nadat hij hier wegging" als ze na zijn laatste vielen, en anders "tegen sc Heerenveen".
    Het gaat om doelpunten waarbij `match_goals.person_id` zijn persoon is en `ours` onwaar.
    **Later:** de kaart staat sinds 23 november 2026 niet meer in de zijkolom, maar in de hoofdkolom, samengevoegd met de kaart met zijn wedstrijden tegen ons (#1545).
  - **De gegevens** komen uit dezelfde leesronde als de seizoenen: `readPlayerSeasonFacts` heeft er `assistGivers` en `againstUs` bij, en `loadPlayerSeasonFacts` deelt de lezing per verzoek.
    `apps/site/src/player-aside.ts` rekent de kaarten uit.
  - **Nieuw in het designsysteem:** `FigureList` (namen met een getal aan het eind van de regel) en `stacked` bij `DescriptionList`.
- **Waarom:** een supporter ziet zo in een oogopslag waar en tegen wie een speler scoorde, zonder dat de tabel en de loopbaan iets herhalen.
- **Alternatieven:** de bron in de hoofdkolom laten (het ontwerp zet hem onderaan de zijkolom); bij gelijke assists de eerste noemen (onjuist); een tweede leesronde voor de zijkolom (dubbel werk).
- **Later:** sinds 30 november 2026 zegt die zin "tegen ons" (#1766); zie _Op een kaart heet onze club "we"_ in `redactie/`.
- **Later:** de kaart Tegen ons toont sinds 14 december 2026 geen aparte lijst met doelpunten meer (#2099); de zin staat boven de lijst met wedstrijden.
  `againstUs` is uit `readPlayerSeasonFacts`: de kaart leest haar doelpunten in `player-against.ts`.
- **Later:** sinds 20 december 2026 heet de zijkolom "Meer cijfers en verhalen over deze speler" als de kaart Van de tribune erin staat (#2233).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** `loadPlayerSeasonFacts` bewaart de lezing nu ook 5 minuten in het geheugen (#2367, zie _De gegevens van de spelerspagina staan vijf minuten in het geheugen, met een grens van 100 spelers per lezing_).
- **Later:** de kaart met de uitslagen staat bovenaan de zijkolom, en de kaart over hoe hij speelde staat in de hoofdkolom (_De kaart heet Wedstrijd voor wedstrijd, staat laatst in de hoofdkolom en heeft geen tabel meer_, 23 december 2026).
- **Later:** zie _De eerste keren en de laatste wedstrijd van een speler staan in de kaart Mijlpalen_ (23 december 2026).
- **Later:** sinds 25 december 2026 staat de kaart per competitie er alleen bij twee of meer competities (#2608).
- **Later:** zie _Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin_ en _Vaakst raak tegen met één of twee clubs is een zin_ (25 december 2026, #2611).
- **Later:** bij een doelman en verdediger tellen de twee kaarten sinds 28 december 2026 de nul (_Een doelman en verdediger zien op twee kaarten van hun pagina de nul_, #2796).
- **Later:** sinds 1 januari 2027 staat de kaart Plek op het veld boven de kaart met de uitslagen, als de speler die kaart heeft (_De plek van een speler op het veld komt uit onze opstellingen_).
