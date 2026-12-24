# De seizoenkiezer zet voor papier een tweede regel tekst neer

- **Datum:** 14 december 2026
- **Besluit:** `SeasonPicker` zet in het formulier een regel met het gekozen seizoen, die alleen op papier te zien is.
  Op papier zijn de lijst en de knop weg.
  De regel staat in het formulier, zodat er op het scherm geen element naast het formulier bijkomt en de ruimte eromheen gelijk blijft.
  Een keuze waarin het woord van de lijst al staat, zoals "Alle seizoenen", staat er alleen.
- **Waarom:** het label is verborgen met een hulpklasse, en die kan een regel voor papier niet ongedaan maken.
  De lijst zelf tekent elke browser anders, met een eigen kader en pijl.
- **Alternatieven:** de lijst met CSS kaal maken (kan het label niet terughalen en verschilt per browser).
