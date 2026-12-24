# E2e-tests alleen voor wat anders ongemerkt kapotgaat

- **Datum:** 22 oktober 2026
- **Besluit:** Playwright test in een echte browser alleen wat axe en de unit-tests niet zien en wat zonder test ongemerkt kapotgaat: axe met onze eigen controles op elke pagina, geen verzoeken naar een ander domein, en de foutpagina zonder database en zonder JavaScript.
  Maten, breedtes en uitlijning krijgen geen e2e-test; die kijk je na in Storybook en in de review.
  Stylelint weigert `100vw` als breedte.
- **Waarom:** een test met een maat moet mee veranderen bij elke keuze in het ontwerp, zoals bij #117, en legt dus het ontwerp vast in plaats van gedrag.
  `home.spec.ts` herhaalde de unit-tests van de homepage.
  Een lintregel vangt `100vw` eerder en goedkoper dan een browser.
  Minder tests in de browser maken CI sneller en een pull request kleiner.
- **Alternatieven:** alle tests laten staan.
  Of de maten in de tests uit de tokens lezen, zodat ze meebewegen; dan testen ze nog steeds het ontwerp.
  Of visuele regressietests met schermafbeeldingen; dat is een nieuw hulpmiddel, en de referentiebeelden vragen onderhoud.
