# Een rij van de tabel met doelpuntenmakers heeft een of meer spelers

- **Datum:** 4 november 2026
- **Besluit:** een rij van `TopScorersTable` heeft de plaats, de doelpunten en een of meer spelers (`players`), niet meer één speler (#710).
  Bij meer dan één speler staan alle namen in één rijkop (`th scope="row"`), elk als `PlayerName`, gescheiden door een komma en een spatie.
  - **Het afbreken:** elke naam met zijn komma is één blok (`hf-top-scorers-name`, `display: inline-block`), dus de cel breekt tussen namen en niet in een naam: "Van der Meer" blijft heel.
    Is één naam breder dan de cel, dan breekt hij toch in zichzelf, zodat een smalle tabel niet breder wordt.
    Het blok staat bovenaan, zodat de plaats, de doelpunten en de balk op de hoogte van de eerste regel blijven.
  - **Een speler:** een rij met één speler geeft dezelfde HTML als voorheen, zonder blok om de naam.
  - **De doelpunten en de balk:** er is één cel en één balk per rij, en ze gelden per speler.
    Het component zegt dat niet in de cel: de plaats en de komma's maken duidelijk dat de spelers gelijk staan.
  - **De pagina:** de pagina kiest de rijen (zie _Spelers met evenveel doelpunten delen één rij in de korte tabel met doelpuntenmakers_ in `site/`), en het verhaal heeft een voorbeeld met gedeelde rijen naast dat met één speler per rij.
- **Waarom:** de kaart op de pagina van een club werd te lang door spelers met één of twee doelpunten.
  Dat het component rijen met meer spelers neemt, houdt de samenvoeging op één plek: de pagina Spelers geeft rijen met één speler en heeft geen tweede tabel nodig.
- **Alternatieven:** een tweede component voor de korte vorm (twee tabellen met dezelfde kolommen en dezelfde balk); de speler als lijst in de cel (een lijst in een rijkop leest een schermlezer als losse items, en dit is één regel tekst); de namen laten breken waar ze willen (een naam valt uit elkaar).
- **Later:** zie _Spelers met evenveel doelpunten delen één rij in de korte tabel met doelpuntenmakers_ in `site/` (4 november 2026): de korte vormen geven het component rijen met meer dan één speler.
- **Later:** zie _Een spelersnaam mag afbreken op een spatie, ook in een tabel_ (5 november 2026): het blok om elke naam (`hf-top-scorers-name`) en de regel "Van der Meer" blijft heel zijn weg.
- **Later:** zie _`TopScorersTable` heeft de kolom D/W, en `tableColumns` heeft één afkorting van twee letters_ (7 november 2026): met `showGoalsPerMatch` heeft elke speler een eigen rij, ook als een rij er meer had.
- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ (26 december 2026, #2650): een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
