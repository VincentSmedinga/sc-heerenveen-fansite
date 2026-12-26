# `TopScorersTable` heeft de kolom D/W, en `tableColumns` heeft één afkorting van twee letters

- **Datum:** 7 november 2026
- **Besluit:** `TopScorersTable` krijgt de optie `showGoalsPerMatch` en een tekst `goalsPerMatch` bij elke speler (#819), en `tableColumns` krijgt `goalsPerMatch`, met de afkorting D/W en het woord "doelpunten per wedstrijd".
  - **De kolom:** na de doelpunten, met D/W voor het oog en "doelpunten per wedstrijd" voor een schermlezer, en de waarde als tekst in de cel.
    De staaf blijft een aandeel van de topscorer.
  - **Een rij per speler:** met de optie splitst het component een rij waar spelers delen, en de spelers houden hun plaats en hun doelpunten.
    Zonder de optie blijft de tabel precies zoals hij was, met gedeelde rijen en de kolommen #, Speler en D.
  - **De regel onder de tabel:** met de optie staat er "D doelpunten, D/W doelpunten per wedstrijd" (`tableLegend`) en een zin die zegt wat D/W is: de doelpunten gedeeld door de wedstrijden die de speler speelde, ook als invaller, volgens de selectie op Wikipedia.
    Zonder de optie is er geen zin.
  - **De pagina kiest:** het component rekent D/W niet uit en weet niet wanneer het mag (zie _De doelpuntenmakers op Spelers tonen D/W waar de wedstrijden van elke speler bekend zijn_ in `site/`).
  - **Uitzondering op één letter:** D/W is twee letters en een schuine streep.
    De test van `tableColumns` laat D/W toe en laat de regel voor G, D en P staan.
- **Waarom:** de projecteigenaar noemt de kolom D/W, en "D" zou niet zeggen wat het is, want D is al doelpunten.
  Twee spelers kunnen niet één D/W delen, dus de kolom vraagt een rij per speler.
- **Alternatieven:** een andere letter voor de kolom (de projecteigenaar koos D/W).
  Een regel achter de naam, zoals bij de hoofdtrainers (#812), die de gedeelde rijen laat staan.
- **Later:** dit vult _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_ (2 november 2026) aan met één afkorting van twee letters, en vervangt voor tabellen met de kolom het deel van _Een rij van de tabel met doelpuntenmakers heeft een of meer spelers_ (4 november 2026) dat rijen met meer dan één speler toestaat.
- **Later:** zie _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026): `goalsPerMatch` heeft een eigen pictogram, en de zin onder de tabel begint met "Doelpunten per wedstrijd" in plaats van "D/W".
- **Later:** zie _`TopScorersTable` sorteert op doelpunten en minuten per doelpunt_ (23 december 2026): `showGoalsPerMatch`, `goalsPerMatch` en het pictogram ervan zijn weg.
- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ (26 december 2026, #2650) in `designsysteem/`: een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
