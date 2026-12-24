# Een speler heeft in elk seizoen het land van zijn persoon

- **Datum:** 16 november 2026
- **Besluit:** de site toont voor een speler één land, dat van de persoon (`persons.country`), in elk seizoen.
  Het land van een rij in een seizoen (`players.country`) toont de site alleen als de rij geen persoon heeft of de persoon geen land.
  De positie van een seizoen blijft voorgaan op de linie van de persoon.
  De kolom `players.country` blijft, en de import vult haar en een persoon zonder land er nog steeds uit.
- **Waarom:** een speler heeft één land in zijn loopbaan, en een verbetering van de redactie moet overal te zien zijn.
  De redactie kan het land van een seizoen nergens zetten, dus een fout land in de selectietabel was niet te verbeteren.
  De verschillen tussen de twee zijn bijna steeds twee bronnen die elk een andere nationaliteit kiezen.
  Een speler speelt wel echt op een andere plek in een ander seizoen, dus de positie blijft zoals ze was.
- **Alternatieven:** het land van het seizoen laten voorgaan (een verbetering is dan niet te zien); het land van het seizoen ook in het beheer laten zetten (hetzelfde antwoord per seizoen invullen); de kolom `players.country` weghalen (de import gebruikt haar als bron voor een persoon zonder land).
- **Later:** vervangt de regel over het land in _Een persoon heeft een linie en een land, en een seizoen kan afwijken_.
