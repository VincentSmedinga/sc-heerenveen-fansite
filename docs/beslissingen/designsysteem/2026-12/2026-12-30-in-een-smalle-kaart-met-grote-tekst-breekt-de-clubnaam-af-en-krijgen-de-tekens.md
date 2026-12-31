# In een smalle kaart met grote tekst breekt de clubnaam af en krijgen de tekens de hele tabel

- **Datum:** 30 december 2026
- **Besluit:** is de kaart Vorm smaller dan 12 em, dan mag de clubnaam afbreken en staan de vijf tekens op een eigen regel over de hele tabel (#2978).
  - De naam breekt met een streepje waar de browser dat kan, en anders op elke letter.
  - De pijl staat bovenaan, naast de naam.
    De naam is minstens zo hoog als de pijl, zodat de tekens eronder komen.
  - De ruimte in de cellen en tussen de tekens en de grootte van de knop blijven zoals ze zijn.
  - De geopende wedstrijden maken de tabel nooit breder (`contain: inline-size`).
- **Waarom:** er verdwijnt niets en er is niets om zijwaarts te schuiven.
  De grens staat in em, dus ze geldt bij elke manier van tekst vergroten, ook als de browser nog geen woorden afbreekt.
  Bij tekst op 200% was de tabel 294 pixels breed, in een kaart van 260 pixels op een telefoon van 390.
- **Nadeel:** met tekst op 200% blijft er op 320 pixels weinig ruimte naast de pijl, en breekt "sc Heerenveen" over vier regels.
- **Alternatieven:** de tabel in haar eigen vlak laten schuiven, maar dan vallen namen weg.
  De tekens of de cellen dichter op elkaar zetten.
  De pijl kleiner maken.
