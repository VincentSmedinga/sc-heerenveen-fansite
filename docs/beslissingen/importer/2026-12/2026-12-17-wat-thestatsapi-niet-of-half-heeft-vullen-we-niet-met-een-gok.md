# Wat TheStatsAPI niet of half heeft, vullen we niet met een gok

- **Datum:** 17 december 2026
- **Besluit:** de stap vult niets in wat de bestanden niet zeker zeggen (#2174).
  Het rugnummer van onze spelers komt uit onze selectie, dat van de tegenstander blijft leeg, en niemand is aanvoerder.
  Een assist koppelen we alleen als het team één doelpunt maakte en precies één speler één assist heeft.
  Een assist die zo leeg blijft, houdt het verslag niet op `bezig`.
  Een naam van ons die niet past, is een fout.
- **Waarom:** de rugnummers van de API zijn die van nu, en een verkeerd feit is erger dan een leeg veld.
- **Alternatieven:** de rugnummers van de API overnemen; assists verdelen over de doelpunten in de volgorde van de tijdlijn.
- **Later:** een naam van ons die niet past, is vanaf 22 december 2026 alleen nog een fout in 2025/26; in eerdere seizoenen maakt de stap de speler aan (zie _Een speler die niet in de selectie van het seizoen staat, maakt de stap aan_).
- **Later:** een assist die zo leeg blijft, telt vanaf 29 december 2026 in de totalen en de lijsten van assists, zonder doelpunt (zie _We bewaren het aantal assists per speler per wedstrijd_).
  Bij het doelpunt blijft hij leeg.
