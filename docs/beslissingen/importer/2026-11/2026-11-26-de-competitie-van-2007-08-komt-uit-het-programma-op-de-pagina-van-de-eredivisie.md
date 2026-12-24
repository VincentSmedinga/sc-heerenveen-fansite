# De competitie van 2007/08 komt uit het programma op de pagina van de Eredivisie

- **Datum:** 26 november 2026
- **Besluit:** de import van 2007/08 leest de tabellen onder `Programma` op de Nederlandse pagina `Eredivisie 2007/08 (mannenvoetbal)`, voor onze 34 wedstrijden en voor de 306 uitslagen van alle clubs (#1676).
- **Waarom:** de pagina heeft elke wedstrijd met datum en uitslag, en de import is te herhalen, noemt de bron en is te controleren met de eindstand.
  De uitslagen van alle clubs geven het verloop op de ranglijst en de vorm van tegenstanders, zoals vanaf 2010/11.
- **Eigen keuzes bij het bouwen:**
  - Een ingehaalde wedstrijd houdt het nummer van de ronde in de kop, ook al staat ze later op de pagina.
  - De pagina noemt geen jaar: juli tot en met december horen bij 2007, de andere maanden bij 2008.
  - De clubnamen en de controle komen van de eindstand op dezelfde pagina, die de import niet opslaat (`import:tables` doet dat).
  - De pagina staat in `wikipedia_pages` met de soort `programme`, zodat de bronvermelding "Programma Eredivisie 2007/08" zegt en het beheer haar bij een competitiewedstrijd vindt.
- **Alternatieven:** de redactie voert 34 wedstrijden met de hand in (veel werk, en zonder controle); alleen onze 34 wedstrijden (geen verloop op de ranglijst).
