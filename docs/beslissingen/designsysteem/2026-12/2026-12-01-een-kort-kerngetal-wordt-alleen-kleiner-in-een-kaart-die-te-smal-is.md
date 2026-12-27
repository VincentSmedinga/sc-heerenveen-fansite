# Een kort kerngetal wordt alleen kleiner in een kaart die te smal is

- **Datum:** 1 december 2026
- **Besluit:** een getal in `KeyFigures` staat altijd op één regel, en een getal van vier tekens of minder wordt alleen kleiner waar zijn kaart er te smal voor is (#1832).
  - Het component geeft zo'n getal zijn breedte in em mee (`--hf-key-figure-width`), opgeteld uit de breedte van elk teken in de koppenletter.
    De lettergrootte is de kleinste van het token en de breedte van de kaart gedeeld door dat getal.
    Ze staat in `--hf-key-figure-short-font-size`: een token bij de lettergroottes, dat `key-figures.css` per getal opnieuw zet.
  - Een teken dat niet in de lijst staat, telt als een hele em, zodat het getal ook dan past.
  - Elke kaart is nu een container, niet alleen de kaart met een lang getal.
  - Een getal van vijf tekens of meer houdt zijn eigen regel: het krimpt mee met een vast deel van de breedte van de kaart.
  - Een bezoeker die de letterafstand groter zet (WCAG 1.4.12) ziet een kort getal dat zijn kaart vult tot ongeveer 7 pixels buiten die kaart steken, in de ruimte ernaast.
    De breedte kent die afstand niet, en er valt niets weg.
- **Waarom:** een getal over twee regels leest als twee getallen, en op een breed scherm is er ruimte genoeg.
  "115" is 1,92 em breed en "+240" 2,54 em, en CSS kan de breedte van een tekst niet opvragen.
  Met de breedte erbij blijft een getal dat past zo groot als eerst.
  Op een telefoon van 320 pixels gaat "+240" van 52 naar 37 pixels en "17–6" naar 38.
- **Alternatieven:** kleinere letters op elke breedte (het getal valt dan overal minder op); alleen het afbreken verbieden (een getal kan dan buiten zijn kaart steken); een vast deel van de kaart per aantal tekens, zoals bij lange getallen (dan krimpt "1,48" ook waar het past, omdat het smaller is dan "+240"); meten met JavaScript (de pagina toont het getal dan eerst te groot, en zonder JavaScript werkt het niet).
- **Later:** sinds 27 december 2026 staan de kerngetallen in de letter van de tekst, en is de breedte van elk teken daarin gemeten; zie _Elk groot cijfer staat in de letter van de tekst_ (#2759).
- **Later:** sinds 27 december 2026 geldt de regel voor een kerncijfer van elke lengte, vanaf 24 pixels; zie _Grote cijfers hebben twee maten, 24 en 18 pixels_ (#2768).
