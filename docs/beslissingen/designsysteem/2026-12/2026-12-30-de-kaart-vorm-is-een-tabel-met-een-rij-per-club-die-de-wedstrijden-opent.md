# De kaart Vorm is een tabel met een rij per club die de wedstrijden opent

- **Datum:** 30 december 2026
- **Besluit:** de kaart Vorm is een `FormTable`: een tabel met een rij per club en een pijl die de laatste vijf wedstrijden in een rij eronder opent (#2974).
  - De cellen en de tekens hebben dezelfde ruimte als in andere tabellen.
  - De tekens staan in een eigen kolom als de kaart daar ruimte voor heeft: vanaf 18 rem (288 pixels) aan inhoud.
    Smaller verdwijnt de kolom en staan de tekens onder de clubnaam, zoals in de kaart op een scherm van 320 pixels.
    De breedte van de kaart bepaalt dat (een container query), niet de breedte van het scherm.
    Een schermlezer hoort de tekens op elke breedte een keer, in hun eigen kolom.
  - Elke wedstrijd in de geopende rij is een `Match`, verteld voor de club van de rij (`club`): de uitslag heeft de kleur van haar resultaat, en haar naam is de zwaarste.
    Er staat geen W, G of V naast; de tekens staan alleen in de rij van de club.
    De uitslag met de twee namen zegt ook zonder kleur wie won, en een schermlezer hoort winst, gelijk of verlies.
  - Elke club opent en sluit los van de andere, en beide zijn eerst dicht.
  - Zonder JavaScript is er geen pijl en staan de wedstrijden open.
  - De pijl is in deze tabel altijd even duidelijk, ook waar een muis boven de rij kan hangen.
  - De tabel toont geen punten en doelpunten.
- **Waarom:** de vorm van de twee clubs staat dan onder elkaar, en de wedstrijden staan bij de club waar ze bij horen.
  Zonder punten en doelpunten past de kolom ook op een telefoon: de tabel heeft 277 pixels nodig met "sc Heerenveen" op één regel, en de kaart heeft er op 360 pixels 294.
  De wedstrijden van de tegenstander staan nergens anders op de site, dus die verdwijnen niet zonder JavaScript.
- **Alternatieven:** een `Disclosure` per club onder de lijst, of één `Disclosure` met beide clubs; dan staan de wedstrijden los van de rij.
  De tekens en de kolommen dichter op elkaar; de projecteigenaar wil dezelfde ruimte als in andere tabellen.
  De tekens altijd onder de naam.
  Ook de punten en de doelpunten in de tabel; de kaart gaat over de vorm, en met die kolommen past een club op een telefoon niet op één regel.
  `TopScorersTable` of `DataTable` uitbreiden; die zijn voor spelers en voor sorteren, en hun rijen zien er anders uit.
- **Later:** zie _In een smalle kaart met grote tekst breekt de clubnaam af en krijgen de tekens de hele tabel_: in een kaart die smal is voor haar tekst, breekt de clubnaam af en staan de tekens over de hele tabel.
- **Later:** zie _De geopende wedstrijden in de kaart Vorm zijn korte regels met de dag erachter_ (30 december 2026): elke geopende wedstrijd is een `ShortMatch`, en de eigenschap `club` van `Match` is weg.
