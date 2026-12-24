# De kop van de kaart Jouw voorspellingen is het totaal

- **Datum:** 22 november 2026
- **Besluit:** de kop van de kaart "Jouw voorspellingen" is "X punten", het totaal van de fan, met "Y voorspellingen" in de `Meta`-stijl direct erachter (#1559).
  Bij 1 staat er "1 punt" en "1 voorspelling".
  De regel "1 voorspelling · 0 punten" onder de kop vervalt.
  De kop is nog een `h2`, en de woorden "Jouw voorspellingen" staan als verborgen tekst voor het getal, zodat de kaart (`aria-labelledby`) en de lijst een naam houden: de kop leest als "Jouw voorspellingen: 4 punten, 3 voorspellingen".
  Een fan zonder voorspellingen ziet de kop "Jouw voorspellingen" met de regel "Nog niets. Doe mee aan de Prognose.".
- **Waarom:** het totaal is het getal waar het om gaat, en een kaart zonder naam is voor een schermlezer niet te vinden.
- **Alternatieven:** een losse `aria-label` op de kaart (de kop leest dan als een los getal in de lijst met koppen); de regel onder de kop houden.
- **Later:** zie _De Prognose toont drie volle kaarten, en je voorspellingen staan op een eigen pagina_ (21 december 2026, #2272): de kaart "Jouw voorspellingen" bestaat niet meer; de pagina "Je voorspellingen" heeft een kop zonder totaal, en het totaal staat in de kaart "Je punten".
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
