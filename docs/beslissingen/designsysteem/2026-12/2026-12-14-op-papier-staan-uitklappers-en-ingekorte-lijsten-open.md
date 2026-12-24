# Op papier staan uitklappers en ingekorte lijsten open

- **Datum:** 14 december 2026
- **Besluit:** op papier staan uitklappers en ingekorte lijsten open, behalve de wedstrijden per speler onder de tabellen met doelpuntenmakers (#2110).
  Heeft de lezer zo’n rij zelf geopend, dan staat die er wel.
  - `Disclosure` en de volledige `WikipediaCredit` staan open, zonder pijl.
    Dat doet CSS alleen voor papier, met `::details-content` achter `@supports`.
    Op het scherm blijft de uitklapper dicht.
  - `ShowAll` verbergt de latere regels alleen voor het scherm, en heeft op papier geen knop.
- **Waarom:** zonder dit ontbreken de licentie en de namen van de artikelen op de meeste afdrukken.
  De wedstrijden per speler blijven dicht, omdat er op één pagina 97 van kunnen staan.
- **Nadeel:** sommige pagina’s worden een of twee vellen langer.
  Een browser zonder `::details-content` drukt de uitklappers dicht af, met hun pijl.
- **Alternatieven:** afdrukken wat de lezer open had staan; de uitklappers vlak voor het afdrukken met een script openen (meer code, en daarna weer dichtdoen).
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.
