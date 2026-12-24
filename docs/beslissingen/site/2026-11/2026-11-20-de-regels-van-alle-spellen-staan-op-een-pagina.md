# De regels van alle spellen staan op één pagina

- **Datum:** 20 november 2026
- **Besluit:** de regels van alle spellen staan op `/fans/spelregels`, elk onderdeel in een eigen kaart met een anker (`#prognose`, `#uitblinker`, `#account`).
  Een kaart verschijnt alleen als het onderdeel aan staat, en dan staat hij ook in de balk "Op deze pagina".
  De pagina is er zodra accounts aan staan, ook als geen spel aan staat, en is openbaar en indexeerbaar.
  Ze staat niet in de balk met spellen van Fans, maar is te bereiken met "Spelregels van alle spellen" op `/fans`, met "Spelregels" onder het formulier van de Prognose, op de kaarten met de punten en de voorspellingen, en onder de stand.
- **Waarom:** een supporter zoekt de regels op één plek, en een onderdeel dat uit staat, hoort er niet te staan.
- **Alternatieven:** een regelpagina per spel.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): elke kaart staat er altijd, met zijn link in de balk "Op deze pagina".
- **Later:** zie _Een verhaal bij een wedstrijd heeft een eigen pagina onder `/fans/tribune`_ (20 december 2026): de pagina heeft ook de kaart "Van de tribune" (`#tribune`), voor de kaart Account.
- **Later:** zie _Fans heeft minder tekst: geen ranglijst per jaar bij de Fantest en geen tussenstand bij de Uitblinker_ (21 december 2026, #2267): de link "Spelregels van alle spellen" op `/fans` is weg, en elke link naar de regels heet "Alle spelregels".
- **Later:** zie _Elk spel heeft een eigen pagina met spelregels, zonder overzichtspagina_ (21 december 2026, #2268): de pagina met alle regels is er niet meer, en elk spel heeft zijn eigen pagina.
  De ankers en de balk "Op deze pagina" zijn weg.

- **Datum:** 22 november 2026
- **Besluit:** de telling en het voorbeeld op de pagina komen uit dezelfde getallen als de punten zelf: de tabel uit `pointsPerPart` en de vijf voorbeeldvoorspellingen uit `predictionPoints` (`apps/site/src/fans/prediction-rules.ts`).
  Een test controleert dat het voorbeeld 30, 17, 12, 5 en 5 punten geeft.
  De regel voor gelijke punten is dezelfde als die van de stand.
- **Waarom:** de pagina kan zo niet anders zeggen dan het spel doet.
- **Alternatieven:** de bedragen in de tekst typen.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
