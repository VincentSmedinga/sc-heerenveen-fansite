# Een speler van de redactie en een speler van de import worden één rij

- **Datum:** 10 november 2026
- **Besluit:** vindt de import in een seizoen de speler die de redactie toevoegde of aanpaste, dan schrijft hij naar die rij en maakt hij geen tweede (#1022).
  - **Hoe hij hem vindt:** op de pagina, dan op de naam, en dan op de persoon (`editorsByPerson`), zoals bij een doelpuntenmaker (#1024).
    De persoon vangt een lijst op die een andere titel van hetzelfde artikel linkt.
  - **Wat blijft:** de rij van de redactie, met zijn `id`, zijn bron en de velden van de redactie.
    De import vult aan wat leeg is: het land, de positie, het rugnummer, de pagina en de persoon.
    Wijkt de pagina van de lijst af van een pagina van de redactie, dan houdt de speler ook zijn persoon.
  - **Een persoon zonder artikel:** maakte de redactie een persoon zonder pagina, en linkt de lijst voor die speler wel een pagina, dan wordt hij de persoon van die pagina (`mergeEditorsPersonInto`).
    De naam van de redactie gaat mee, en Wikidata vult daarna de geboortegegevens aan.
  - **Twee rijen van één persoon:** bij het samenvoegen van personen (#1027) en van schrijfwijzen blijft de rij van de redactie, en de andere rij gaat erin op.
    Een naam van de redactie op de persoon die verdwijnt, gaat naar de persoon die blijft.
  - **Wat niet samengaat:** een speler van de redactie zonder pagina en zonder persoon van een artikel, met een andere naam dan de lijst.
    Niets zegt dan dat het dezelfde mens is, en de import raadt niet.
- **Waarom:** twee rijen voor één speler geven twee regels op de pagina Spelers, en doelpunten die over de twee verdeeld raken.
  De redactie koos de speler bewust, dus haar rij is de rij die blijft.
- **Alternatieven:** de rij van de import houden en de velden van de redactie erheen kopiëren (de doelpunten en het verslag van de redactie wijzen dan naar een rij die verdwijnt).
  Op een naam die erop lijkt samenvoegen (twee spelers met bijna dezelfde naam bestaan, zie _Jordy Bruijn en Jordy Buijs zijn twee personen_).
