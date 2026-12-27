# De kaarten Minuten tonen het deel van de speeltijd

- **Datum:** 7 december 2026
- **Besluit:** de kleine kaart Minuten op Spelers en de kaart Minuten op Spelers › Speeltijd tonen per plaats het deel van de speeltijd als percentage, en niet meer de minuten (#1998).
  - **Het deel:** de minuten van de speler gedeeld door het maximum van de verslagen, `maxMinutes`: 90 per wedstrijd, en 120 bij een verlenging.
    De zin onder beide kaarten noemt dat maximum: "Van het maximum van 1.080 minuten in 12 wedstrijden."
  - **De schrijfwijze:** "100%" zonder decimaal, en anders één decimaal met een komma, zoals "87,5%" en "50,0%" (`playingTimeShare`).
    Een deel dat naar 100 zou afronden, blijft "99,9%", zodat alleen wie elke minuut speelde "100%" heeft.
  - **De plaatsen en de staven** volgen nog steeds de minuten, dus de volgorde verandert niet.
  - **De kolom** van de grote kaart heeft het pictogram van de minuten en heet voor een schermlezer en in de legenda "deel van de speeltijd".
    Dat is een uitzondering op de regel dat elke kolom een eigen pictogram heeft, zoals bij "volle wedstrijden" van Negentig minuten.
    Het deel is de speeltijd zelf, als percentage, dus het pictogram van de minuten zegt wat de kolom meet.
    De legenda en de naam voor een schermlezer zeggen welk getal er staat, en het teken % staat bij elk getal.
  - **Het designsysteem:** een rij van `BarList` en van `TopScorersTable` kan een eigen `text` hebben, die in plaats van het getal staat.
- **Waarom:** de kaarten ernaast tonen de minuten al.
  Een percentage zegt meteen hoeveel van het seizoen een speler speelde, ook als een seizoen nog maar een paar verslagen heeft.
- **Alternatieven:** het percentage met een eenheid in `BarList` (`unit="%"`; dan wordt 50 "50%" en niet "50,0%"); de minuten met het percentage erachter (een smalle kaart heeft daar geen ruimte voor); hele percentages (bij een paar wedstrijden zeggen ze te weinig).
- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ (26 december 2026, #2650) in `designsysteem/`: een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
- **Later:** zie _Een spoor van "Wedstrijden per seizoen" is het seizoen van de club_ in `site/` (27 december 2026, #2784): de staaf is zo lang als het deel van de speeltijd.
- **Later:** zie _Een ranglijst met een vast geheel heeft altijd staven_ in `designsysteem/` (27 december 2026, #2787): de kaarten Minuten hebben altijd staven.
