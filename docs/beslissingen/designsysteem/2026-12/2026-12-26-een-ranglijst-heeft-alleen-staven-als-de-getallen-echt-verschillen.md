# Een ranglijst heeft alleen staven als de getallen echt verschillen

- **Datum:** 26 december 2026
- **Besluit:** een ranglijst van spelers toont staven alleen als het hoogste getal 6 of meer is en het laatste getoonde getal hoogstens driekwart van het hoogste is (#2650).
  Anders staan er namen en getallen zonder staaf.
  - De regel staat op één plek, `rankingSharesOf` in `bar/Bar.tsx`, en kijkt naar de rijen die bij het laden in beeld zijn.
    Wie door het inkorten van een gedeelde plaats buiten de lijst valt, telt niet mee.
  - `TopScorersTable` volgt de regel altijd, `BarList` met `ranking`.
    Met `scaleTo` is het hoogste getal dat van de hele lijst.
  - Staven per seizoen, andere lijsten met `BarList` en grafieken vallen er niet onder.
- **Waarom:** de getallen beslissen over de staven, dus klopt elke kaart, ook in een seizoen met andere cijfers.
  Vijf bijna even lange staven, zoals voor 100% tot 92% speeltijd, zeggen niets.
- **Gevolg:** een kaart kan in het ene seizoen wel en in het andere geen staven hebben.
- **Alternatieven:** per kaart vast kiezen; nergens staven in ranglijsten.
- **Later:** zie _Een ranglijst met een vast geheel heeft altijd staven_ (27 december 2026, #2787): met `whole` geldt de regel van driekwart niet meer.
