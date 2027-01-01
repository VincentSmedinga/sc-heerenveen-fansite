# Een buitenlandse speler is een speler met een ander land dan Nederland

- **Datum:** 2 december 2026
- **Besluit:** de kaart Herkomst door de jaren op Historie van Spelers telt een speler als buitenlands als `persons.country` iets anders is dan `NL` (#1896).
  Dat is het land dat de persoon in onze gegevens heeft: bij Wikidata het land waarvoor hij speelde, en anders zijn geboorteland.
  - **Wie telt:** per seizoen de spelers met een rij in de selectie van dat seizoen, één keer per persoon, ook als we niet weten of ze speelden.
    Een speler zonder land telt in geen van beide getallen en niet in het aandeel.
    Komt dat voor, dan zegt de regel over de gegevens het: "Van 3 van de 471 spelers kennen we het land niet."
  - **Gearceerd:** een seizoen waarvan de selectie waarschijnlijk niet compleet is (`deels`, `weinig` of `onbekend` in `squad_completeness`), heeft een gearceerde staaf.
    De legenda onder de grafiek telt ze, en in de tabel heeft zo'n seizoen een voetnoot.
  - **De zin boven de grafiek** noemt het eerste seizoen en het seizoen met het hoogste aandeel van de seizoenen waarvan de selectie waarschijnlijk wel compleet is.
    Een selectie die waarschijnlijk niet compleet is, telt te weinig spelers en zou een te hoog of te laag aandeel geven.
- **Waarom:** het is hetzelfde land als in Doelpunten per land en in het Overzicht per land, dus de getallen spreken elkaar niet tegen.
  Het geboorteland alleen zegt niets over een speler die in Nederland opgroeide.
- **Alternatieven:** het geboorteland alleen; het land waarvoor hij speelde alleen; de nationaliteit (die hebben we niet van elke speler).
- **Later:** zie _Herkomst door de jaren en Leeftijd van de selectie tellen de selectie zoals Spelers die toont_ in `site/` (5 december 2026).
  Een speler die we alleen uit een verslag kennen, telt niet meer mee als een betere bron het seizoen heeft, tenzij de redactie de selectie compleet heeft gemaakt.
  Wie buitenlands is, blijft zoals hier staat.
- **Later:** zie _Historie onder Spelers heet Selecties_ (26 december 2026): de kaart staat op Selecties.
- **Later:** zie _Selecties zet Nederlandse en buitenlandse spelers niet tegenover elkaar_.
- **Later:** een speler uit de wedstrijdgegevens telt nu altijd mee; zie _De kaart Selectie toont iedereen die dat seizoen speelde_ (1 januari 2027) in `site/`.
