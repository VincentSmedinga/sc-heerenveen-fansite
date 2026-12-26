# Elk spel heeft vier kaarten in de zijkolom en dezelfde indeling

- **Datum:** 21 december 2026
- **Besluit:** Prognose, Fjouwer, Uitblinker en de Fantest hebben dezelfde indeling (`GameLayout.tsx`, #2269): de kop met de intro, de kolom met het spel en een zijkolom.
  De kaarten in de zijkolom hebben vaste plekken.
  Uitgelogd staan er "In cijfers" en "Spelregels".
  Ingelogd staan er "Je punten", "Vorige ronde", "Stand", een kaart van het spel zelf en "Spelregels", in die volgorde.
  Een spel laat een kaart weg die het niet heeft: de Uitblinker heeft geen punten en geen stand, en de Fantest heeft alleen "Vorige ronde" en "Spelregels".
- **Besluit:** "In cijfers" toont het aantal fans van dit seizoen en het aantal uit het archief van de Fansite, elk alleen als het spel dat heeft (`game-figures.ts`, één minuut in het geheugen).
  Het geblokkeerde en het opgeheven account tellen niet mee.
  De kop is voor het oog verborgen en elk getal heeft een eigen label.
- **Besluit:** "Je punten" is de sterke kaart met je punten dit seizoen en je plaats; de punten bij één wedstrijd staan in de kaart van die wedstrijd, "Je punten bij deze wedstrijd".
  De kolom "Ronde" in de stand toont de punten van de vorige ronde als tekst (`+3` of `–`), niet als label.
  "Vorige ronde" vervangt de kaarten "Zo deed iedereen het" bij de Prognose en "Uitslag van …" bij de Fantest.
- **Besluit:** de kaart "Eerdere winnaars" heet nu "Uitblinkers", is zacht en toont een tabel (wedstrijd, Uitblinker, gemiddeld cijfer).
  Hij staat alleen ingelogd in de zijkolom van de Uitblinker.
  "Vorige ronde" van de Uitblinker toont ook wat de fan zelf gaf, en de link "Alle cijfers bij de wedstrijd".
  "Vorige ronde" van de Prognose toont de vijf beste voorspellers van die wedstrijd, met de punten.
  De kaart "Punten" is vervangen door "Spelregels", die korter is en linkt naar de pagina met de regels van het spel.
  De Fantest heeft geen pagina met regels, dus geen link.
- **Waarom:** wie van het ene spel naar het andere gaat, vindt dezelfde dingen op dezelfde plek.
  De zes issues die erop volgen (#2270 tot #2275) vullen de kaarten, zonder de indeling te veranderen.
- **Alternatieven:** per spel een eigen zijkolom, zoals het was (elk spel zocht zelf zijn plek); alle kaarten altijd tonen en leeg laten (een kaart zonder inhoud is lawaai).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** bij de Útblinker staan "Uitblinkers" en "Hoogste cijfers" ook zonder login in de zijkolom (26 december 2026, #2683); zie _De kaart "Uitblinkers" staat ook voor een bezoeker bij de Útblinker_.
