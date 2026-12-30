# De kaart Vorm is een tabel met een rij per club die de wedstrijden opent

- **Datum:** 30 december 2026
- **Besluit:** de kaart Vorm is een `FormTable`: een tabel met een rij per club en een pijl die de laatste vijf wedstrijden in een rij eronder opent (#2974).
  - Vanaf 360 pixels breed staan de club, de tekens, de punten, de doelpunten en de pijl op één regel.
    De tekens en de kolommen staan dichter op elkaar dan in andere tabellen, en de pijl heeft een smalle kolom van 1,75 rem.
  - In een smallere ruimte, onder 17 rem, staan de tekens onder de clubnaam.
    Een schermlezer hoort ze op elke breedte in hun eigen kolom.
  - Elke club opent en sluit los van de andere, en beide zijn eerst dicht.
  - Zonder JavaScript is er geen pijl en staan de wedstrijden open.
  - De pijl is in deze tabel altijd even duidelijk, ook waar een muis boven de rij kan hangen.
- **Waarom:** de cijfers van de twee clubs staan dan onder elkaar, en de wedstrijden staan bij de club waar ze bij horen.
  Op een gewone telefoon hoort een club op één regel.
  De wedstrijden van de tegenstander staan nergens anders op de site, dus die verdwijnen niet zonder JavaScript.
- **Alternatieven:** een `Disclosure` per club onder de lijst, of één `Disclosure` met beide clubs; dan staan de wedstrijden los van de rij.
  De tekens altijd onder de naam, of de doelpunten alleen in de geopende rij.
  `TopScorersTable` of `DataTable` uitbreiden; die zijn voor spelers en voor sorteren, en hun rijen zien er anders uit.
